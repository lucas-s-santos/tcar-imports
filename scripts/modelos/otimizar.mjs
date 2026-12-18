// Último passo dos modelos: prepara cada carro para o site SEM perder qualidade.
// - tira só os triângulos que não fazem diferença na tela (erro máximo de meio milímetro),
//   menos na pintura e nos aros: ali qualquer triângulo a menos aparece no reflexo;
// - texturas em WebP, até 2048 px;
// - junta os materiais simples (sem textura) numa paleta e une as peças com o mesmo material,
//   para o navegador desenhar menos vezes por frame;
// - pintura, aros, pinças, pneus, vidros e luzes ficam separados (o site muda esses materiais);
// - comprime a malha com Draco (com bastante precisão nas normais, para o reflexo da
//   pintura ficar liso).
//
// Uso: node scripts/modelos/otimizar.mjs <pasta de saída> <arquivos .glb...>
// Exemplo: node scripts/modelos/otimizar.mjs public/models modelos-originais/hd-preparados/*.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, flatten, join, palette, prune, simplifyPrimitive, textureCompress, weld } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});

// Materiais que o site procura pelo nome, ou que não podem virar paleta (transparentes, que brilham).
const KEEP = /^paint|^rim|^caliper|^tire|glass|light|lamp|emiss|head|tail|brake|window|vidro/i;
const keep = (material) =>
  KEEP.test(material.getName()) ||
  material.getAlphaMode() !== "OPAQUE" ||
  material.getEmissiveFactor().some((value) => value > 0) ||
  material.getExtension("KHR_materials_transmission");

// Pintura e aros não são simplificados (o reflexo mostra qualquer diferença).
const NO_SIMPLIFY = /^paint|^rim/i;

// Uma imagem PNG válida de 1x1 pixel (a "textura falsa" do palette, logo abaixo).
const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

function stats(doc) {
  const root = doc.getRoot();
  const parts = root.listMeshes().reduce((sum, mesh) => sum + mesh.listPrimitives().length, 0);
  return `${parts} peças, ${root.listMaterials().length} materiais`;
}

const [outDir, ...files] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

for (const file of files) {
  const doc = await io.read(file);
  const name = file.split(/[\\/]/).pop();
  const before = stats(doc);

  // O palette pula materiais com textura. Para manter um material separado,
  // damos a ele uma textura falsa durante o palette e tiramos logo depois.
  const dummy = doc.createTexture("keep").setImage(ONE_PIXEL_PNG).setMimeType("image/png");
  const kept = doc.getRoot().listMaterials().filter((material) => keep(material) && !material.getBaseColorTexture());
  kept.forEach((material) => material.setBaseColorTexture(dummy));
  await doc.transform(dedup(), palette({ min: 2 }));
  kept.forEach((material) => material.setBaseColorTexture(null));
  dummy.dispose();

  await doc.transform(
    flatten(),
    join({ keepNamed: false }),
    weld(),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [2048, 2048] }),
    prune(),
  );

  // Simplifica peça por peça, pulando pintura e aros.
  // error = quanto a forma pode mudar, em fração do tamanho da peça (0,0001 ≈ meio milímetro num carro).
  await MeshoptSimplifier.ready;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      if (NO_SIMPLIFY.test(primitive.getMaterial()?.getName() ?? "")) continue;
      simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: 0, error: 0.0001 });
    }
  }

  doc
    .createExtension(KHRDracoMeshCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
      quantizationBits: { POSITION: 16, NORMAL: 12, TEX_COORD: 12, COLOR: 8, GENERIC: 12 },
    });
  await io.write(`${outDir}/${name}`, doc);

  const mb = (path) => (fs.statSync(path).size / 1e6).toFixed(2);
  console.log(`${name.padEnd(13)} ${before} -> ${stats(doc)} | ${mb(file)} -> ${mb(`${outDir}/${name}`)} MB`);
}
