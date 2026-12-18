# TCAR Concept

Redesign **conceito não oficial** da TCAR Imports (loja de carros de luxo do Tatuapé/SP), feito por Lucas Silva como projeto de portfólio.

Landing page 3D com showroom, configurador (pintura, acabamento, aros, pinças de freio, parede de luz, faixas e faróis), corrida de 0 a 100, velocímetro com os carros caindo na rolagem, vista de cima da coleção, agendamento de test drive (só demonstração, nada é enviado) e footer em que um carro faz drift e escreve TCAR no chão.

![Hero](docs/prints/hero.jpg)

| Configurador | Corrida de 0 a 100 |
| --- | --- |
| ![Configurador](docs/prints/configurador.jpg) | ![Corrida](docs/prints/corrida.jpg) |
| **Túnel de vento** | **Test drive VIP** |
| ![Túnel de vento](docs/prints/tunel-de-vento.jpg) | ![Test drive](docs/prints/test-drive.jpg) |

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · React Three Fiber + drei · GSAP · Lenis

## Rodando

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Como os modelos 3D foram preparados

Os arquivos finais ficam em `public/models/`. Os originais do Sketchfab (pesados) não vão para o repositório: ficam em `modelos-originais/`, que está no `.gitignore`.

Os carros usam a malha original, em alta qualidade (de 180 mil a 640 mil triângulos cada).

1. **Blender**: `scripts/modelos/separar-rodas.py` abre os originais e dá o mesmo nome às peças em todos os carros (`Paint` = pintura, `Rim` = aro, `Caliper` = pinça de freio), para o configurador poder pintar cada uma. Quando o aro vem misturado com o pneu ou com a carroceria, o script separa pela posição dentro da roda. Também tira o que não é carro (o Senna veio com um fundo de estúdio).
   ```bash
   blender -b --factory-startup --python scripts/modelos/separar-rodas.py -- modelos-originais modelos-originais/hd-preparados
   ```
2. **Otimização final**: `scripts/modelos/otimizar.mjs` tira só os triângulos que não aparecem (erro de meio milímetro, e nunca na pintura nem nos aros), passa as texturas para WebP 2048, junta materiais simples numa paleta (menos chamadas de desenho por frame) e comprime com Draco.
   ```bash
   node scripts/modelos/otimizar.mjs public/models modelos-originais/hd-preparados/*.glb
   ```

## Créditos dos modelos 3D (CC BY 4.0)

Os modelos foram simplificados, comprimidos e ganharam pintura nova.

- "2023 Ferrari SF90 XX Stradale" por Ddiaz Design: https://sketchfab.com/3d-models/2023-ferrari-sf90-xx-stradale-2c80c667232544649328cf3589921bcd
- "Porsche 911 GT3" por ChevroletSS: https://sketchfab.com/3d-models/porsche-911-gt3-78d5c47ab2554c2592b7e499179a0792
- "Lamborghini Revuelto" por Anatolian Studios: https://sketchfab.com/3d-models/lamborghini-revuelto-099b60042519463ead19ce054d479724
- "mclaren-senna free" por techwithanass: https://sketchfab.com/3d-models/mclaren-senna-free-a79094c48a684c0faf0c67276cc7fadd
- "BMW m4 CSL 2023" por Black Snow: https://sketchfab.com/3d-models/bmw-m4-csl-2023-26d05968e63b4fc28205cbb9abb0ea41

Licença: https://creativecommons.org/licenses/by/4.0/

Este projeto não tem relação oficial com a TCAR Imports nem com as montadoras citadas.
