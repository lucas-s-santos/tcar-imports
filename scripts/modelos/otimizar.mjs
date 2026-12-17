// Último passo dos modelos: deixa cada carro leve para o site.
// - junta os materiais simples (sem textura) numa paleta e une as peças com o mesmo material,
//   para o navegador desenhar menos vezes por frame;
// - pintura, aros, pinças, pneus, vidros e luzes ficam separados (o site muda esses materiais);
// - comprime a malha com Draco.
//
// Uso: node scripts/modelos/otimizar.mjs <pasta de saída> <arquivos .glb...>
// Exemplo: node scripts/modelos/otimizar.mjs public/models modelos-originais/rodas-separadas/*.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, flatten, join, palette, prune } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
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
  const dummy = doc.createTexture("keep").setImage(new Uint8Array([137, 80, 78, 71])).setMimeType("image/png");
  const kept = doc.getRoot().listMaterials().filter((material) => keep(material) && !material.getBaseColorTexture());
  kept.forEach((material) => material.setBaseColorTexture(dummy));
  await doc.transform(dedup(), palette({ min: 2 }));
  kept.forEach((material) => material.setBaseColorTexture(null));
  dummy.dispose();

  await doc.transform(flatten(), join({ keepNamed: false }), prune());

  doc
    .createExtension(KHRDracoMeshCompression)
    .setRequired(true)
    .setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER });
  await io.write(`${outDir}/${name}`, doc);

  const mb = (path) => (fs.statSync(path).size / 1e6).toFixed(2);
  console.log(`${name.padEnd(13)} ${before} -> ${stats(doc)} | ${mb(file)} -> ${mb(`${outDir}/${name}`)} MB`);
}
