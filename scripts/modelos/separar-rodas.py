# Prepara os carros originais do Sketchfab para o configurador poder pintar cada parte.
#
# Cada modelo do Sketchfab chama essas peças de um jeito. Este script deixa todos iguais:
#   "Paint"   = pintura da carroceria
#   "Rim"     = aro da roda
#   "Caliper" = pinça de freio
# A aparência original de cada peça é mantida (só o nome muda); quem troca a cor é o site.
#
# Uso (no terminal, sem abrir a interface do Blender):
#   blender -b --factory-startup --python scripts/modelos/separar-rodas.py -- <pasta de entrada> <pasta de saída>
#
# A entrada são os .glb originais, sem simplificar (modelos-originais). Depois rode
# scripts/modelos/otimizar.mjs na pasta de saída para comprimir e gerar os arquivos de public/models.

import sys
import bpy
import bmesh
from mathutils import Vector

# Para cada carro: o arquivo original e quais materiais são pintura, aro e pinça.
# "misturado" = material que tem o aro junto com outra coisa (pneu ou peças da carroceria).
#   Nesse caso o script mede cada pedaço da malha e decide pela posição: dentro da roda
#   e perto do centro = aro; na borda (pneu) ou fora da roda (carroceria) = fica como está.
# "pneu" = material usado só para achar onde ficam as 4 rodas.
# "remover" = objetos que não fazem parte do carro.
# "pintura" usa o nome exato (outros materiais começam igual, ex.: EXT_Carpaint_Plastic).
CARROS = {
    "911-gt3": {
        "arquivo": "porsche_911_gt3.glb",
        "pintura": ["EXT_Carpaint.004"],
        "aro": ["EXT_Rim"],
        "pinca": ["Brake_Caliper", "EXT_caliper_AT"],
    },
    "revuelto": {
        "arquivo": "lamborghini_revuelto.glb",
        "pintura": ["car_paint_v3_03", "M_CarPaint"],
        "aro": ["M_WheelRim"],
        "pinca": ["M_Caliper"],
    },
    "senna": {
        "arquivo": "mclaren-senna_free.glb",
        "remover": ["Object_45"],  # o "estúdio" (fundo curvo de 20 m) que veio junto no arquivo
        "pintura": ["BodyPaint"],
        "misturado": "wire_162162162",
        "pneu": "wire_162162162",
        "pinca": ["wire_135006006"],
    },
    "m4": {
        "arquivo": "bmw_m4_csl_2023.glb",
        "pintura": ["M4xNME_Paint"],
        "misturado": "M4xNME_Black",
        "pneu": "Scene_-_Root",
        "pinca": ["amdb11_caliper"],
    },
    "sf90": {
        "arquivo": "2023_ferrari_sf90_xx_stradale.glb",
        "pintura": ["Ferrari_SF90XXStradale_2024Paint_Material"],
        "misturado": "Ferrari_SF90XXStradale_2024_Wheel1A",
        "pneu": "Ferrari_SF90XXStradale_2024_Wheel1A",
        "pinca": ["Ferrari_SF90XXStradale_2024_Callipers"],
    },
}

LIMITE_ARO = 0.8  # até 80% do raio da roda é aro; daí para fora é pneu


def comeca_com(nome, prefixos):
    return any(nome.startswith(prefixo) for prefixo in prefixos)


def faces_do_material(prefixo):
    """Centro (no mundo) de cada face que usa um material começando com o prefixo."""
    centros = []
    for objeto in bpy.context.scene.objects:
        if objeto.type != "MESH":
            continue
        for face in objeto.data.polygons:
            slot = objeto.material_slots[face.material_index] if objeto.material_slots else None
            if slot and slot.material and slot.material.name.startswith(prefixo):
                centros.append(objeto.matrix_world @ face.center)
    return centros


def achar_rodas(prefixo_pneu):
    """As 4 rodas: divide as faces do pneu em 4 cantos e mede cada canto.
    O comprimento do carro fica no eixo Y do Blender e a largura no X."""
    centros = faces_do_material(prefixo_pneu)
    meio_x = sum(c.x for c in centros) / len(centros)
    meio_y = sum(c.y for c in centros) / len(centros)
    rodas = []
    for lado_x in (-1, 1):
        for lado_y in (-1, 1):
            canto = [c for c in centros if (c.x - meio_x) * lado_x > 0 and (c.y - meio_y) * lado_y > 0]
            menor = Vector((min(c.x for c in canto), min(c.y for c in canto), min(c.z for c in canto)))
            maior = Vector((max(c.x for c in canto), max(c.y for c in canto), max(c.z for c in canto)))
            raio = max(maior.y - menor.y, maior.z - menor.z) / 2
            rodas.append({"x": (menor.x, maior.x), "centro": (menor + maior) / 2, "raio": raio})
    return rodas


def distancia_na_roda(ponto, rodas):
    """Quanto o ponto está longe do eixo da roda (1 = na borda do pneu). None = fora das rodas."""
    for roda in rodas:
        folga = 0.05 * roda["raio"]
        if roda["x"][0] - folga <= ponto.x <= roda["x"][1] + folga:
            centro = roda["centro"]
            distancia = ((ponto.y - centro.y) ** 2 + (ponto.z - centro.z) ** 2) ** 0.5 / roda["raio"]
            if distancia < 1.03:
                return distancia
    return None


def indice_do_material(objeto, material):
    if material.name not in objeto.data.materials:
        objeto.data.materials.append(material)
    return list(objeto.data.materials).index(material)


def separar_misturado(prefixo, rodas):
    """Passa para um material "Rim" só as faces do aro, pedaço por pedaço da malha."""
    original = next(m for m in bpy.data.materials if m.name.startswith(prefixo))
    aro = original.copy()  # mesma aparência do original
    aro.name = "Rim"
    for objeto in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        indices = [i for i, m in enumerate(objeto.data.materials) if m and m.name.startswith(prefixo)]
        if not indices:
            continue
        malha = bmesh.new()
        malha.from_mesh(objeto.data)
        malha.faces.ensure_lookup_table()
        faces = {f for f in malha.faces if f.material_index in indices}
        indice_aro = indice_do_material(objeto, aro)

        # Pedaços soltos da malha (faces ligadas entre si).
        while faces:
            pedaco, fila = set(), [faces.pop()]
            while fila:
                face = fila.pop()
                pedaco.add(face)
                for aresta in face.edges:
                    for vizinha in aresta.link_faces:
                        if vizinha in faces:
                            faces.remove(vizinha)
                            fila.append(vizinha)

            distancias = [distancia_na_roda(objeto.matrix_world @ f.calc_center_median(), rodas) for f in pedaco]
            if any(d is None for d in distancias):
                continue  # o pedaço sai da roda: é carroceria, fica como está
            for face, distancia in zip(pedaco, distancias):
                if distancia < LIMITE_ARO:
                    face.material_index = indice_aro

        malha.to_mesh(objeto.data)
        malha.free()


def e_pintura(nome, nomes):
    """O nome é um dos da lista, ou uma cópia dele que o Blender numerou (ex.: "BodyPaint.001").
    O glTF permite dois materiais com o mesmo nome; o Blender renomeia o segundo assim."""
    for original in nomes:
        resto = nome[len(original) + 1 :]
        if nome == original or (nome.startswith(original + ".") and resto.isdigit()):
            return True
    return False


def nomear_pintura(nomes):
    """Os materiais com esses nomes (e as cópias numeradas) viram um só, chamado "Paint"."""
    pintura = bpy.data.materials[nomes[0]]
    for objeto in bpy.context.scene.objects:
        if objeto.type != "MESH":
            continue
        for slot in objeto.material_slots:
            if slot.material and e_pintura(slot.material.name, nomes):
                slot.material = pintura
    pintura.name = "Paint"


def juntar_materiais(prefixos, nome):
    """O primeiro material com esses nomes vira o material "nome", e as outras peças passam a usá-lo."""
    novo = next(m for m in bpy.data.materials if comeca_com(m.name, prefixos))
    for objeto in bpy.context.scene.objects:
        if objeto.type != "MESH":
            continue
        for slot in objeto.material_slots:
            if slot.material and comeca_com(slot.material.name, prefixos):
                slot.material = novo
    novo.name = nome


def preparar(entrada, saida, regras):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=entrada)
    for nome in regras.get("remover", []):
        bpy.data.objects.remove(bpy.data.objects[nome])

    if "misturado" in regras:
        separar_misturado(regras["misturado"], achar_rodas(regras["pneu"]))
    else:
        juntar_materiais(regras["aro"], "Rim")
    juntar_materiais(regras["pinca"], "Caliper")
    nomear_pintura(regras["pintura"])

    bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", export_image_format="AUTO")
    print(f"OK {saida}: pintura {len(faces_do_material('Paint'))}, aro {len(faces_do_material('Rim'))}, pinça {len(faces_do_material('Caliper'))} faces")


argumentos = sys.argv[sys.argv.index("--") + 1 :]
pasta_entrada, pasta_saida = argumentos[0], argumentos[1]
for nome, regras in CARROS.items():
    preparar(f"{pasta_entrada}/{regras['arquivo']}", f"{pasta_saida}/{nome}.glb", regras)
