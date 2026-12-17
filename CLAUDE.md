# TCAR Concept — landing page 3D de carros de luxo

Redesign CONCEITO não oficial da TCAR Imports (tcar.com.br), loja de carros de luxo do Tatuapé/SP.
Objetivo: portfólio do Lucas e vídeo de Reels mostrando desktop e mobile lado a lado.
Selo visível no site: "Conceito não oficial · feito por Lucas Silva".

## Referência
- `referencias/video-bayline.mp4`: site de referência (Bayline). Queremos igual ou melhor.
- `referencias/01..13-*.jpg`: prints de cada seção do vídeo, numerados na ordem da página.
- Se não conseguir abrir o vídeo, use os prints.

## Stack
Next.js (App Router) + TypeScript + Tailwind, React Three Fiber + drei, GSAP ScrollTrigger + Lenis.
Deploy na Vercel. Mobile-first e totalmente responsivo.

## Identidade
- Fundo escuro, dourado #C9A227 como destaque.
- Tipografia grande e intencional, sem cara de template ou de IA.
- Não usar logos oficiais das montadoras.

## Carros (5)
Ferrari SF90 XX Stradale, Porsche 911 GT3, Lamborghini Revuelto, McLaren Senna, BMW M4 CSL.
Créditos (CC BY 4.0, mostrar no site):
- "2023 Ferrari SF90 XX Stradale" por Ddiaz Design — sketchfab.com/3d-models/2023-ferrari-sf90-xx-stradale-2c80c667232544649328cf3589921bcd
- "Porsche 911 GT3" por ChevroletSS — sketchfab.com/3d-models/porsche-911-gt3-78d5c47ab2554c2592b7e499179a0792
- "Lamborghini Revuelto" por Anatolian Studios — sketchfab.com/3d-models/lamborghini-revuelto-099b60042519463ead19ce054d479724
- "mclaren-senna free" por techwithanass — sketchfab.com/3d-models/mclaren-senna-free-a79094c48a684c0faf0c67276cc7fadd
- "BMW m4 CSL 2023" por Black Snow — sketchfab.com/3d-models/bmw-m4-csl-2023-26d05968e63b4fc28205cbb9abb0ea41
Arquivos: `public/models/sf90.glb`, `911-gt3.glb`, `revuelto.glb`, `senna.glb`, `m4.glb`.
- Modelos .glb já otimizados em `public/models/` (~150-180 mil triângulos, Draco + texturas WebP 1024). Carregar com useGLTF do drei (Draco já incluso).
- Pintura: o material da lataria se chama "Paint" em todos os modelos (o Revuelto tem também "Paint_2"). Para trocar a cor, mudar todos os materiais cujo nome começa com "Paint".
- Cada modelo veio numa escala diferente: ao carregar, medir a caixa (Box3) e escalar para todos terem o mesmo comprimento, centralizados e com as rodas no chão (y = 0).
- Originais sem tratamento ficam em `modelos-originais/` (não importar no site; adicionar ao .gitignore).
- Crédito do autor de cada modelo visível na tela.
- Dados em um array simples em `lib/cars.ts` (nome, potência, 0-100, velocidade máxima, cores). Usar ficha técnica oficial.
- Enquanto os .glb não existirem, usar uma caixa/placeholder no lugar do carro.

## Seções
1. Loader com logo TCAR. (print 01)
2. Hero 3D: chão espelhado (MeshReflectorMaterial, blur leve, reflexo escurecendo ao fundo), estúdio escuro com feixes de luz verticais e névoa leve, carros lado a lado. Clique entra no showroom. (prints 02, 03)
3. Showroom: corredor com arcos de luz dourada e carros nas vagas. (print 04)
4. Configurador: cor da pintura (só no material "Paint" do .glb, transição suave), faixas on/off (textura sobre a pintura), parede de luz (combina com a cor / branca), faróis on/off (emissive), câmera frente/lado/trás/topo com transição GSAP, ficha técnica, anterior/próximo. (prints 05, 06)
5. Corrida 0-100 entre os carros, com os tempos. (print 07)
6. Números grandes com efeito de fluxo de ar por carro. (print 08)
7. Vista de cima com todos os carros; clique abre o configurador. (print 11)
8. Test drive VIP (carro, nome, data). Só demonstração, sem envio real. Botão WhatsApp para (35) 98886-2172 com o carro escolhido na mensagem. (print 12)
9. Footer com letras 3D "TCAR" que um carro derruba ao passar. (print 13)

Fase 2 (depois): galeria de fotos arrastável em curva (print 09) e conta-giros com vídeos (print 10).

## Regras
- Mobile: menos luzes e sombras, DPR máximo 1.5, lazy load dos modelos, fallback em imagem se o WebGL falhar.
- Código simples e legível, componentes pequenos, sem padrões avançados. O Lucas precisa conseguir explicar o código.
- Trabalhar por etapas: primeiro estrutura do projeto + hero. Mostrar e esperar aprovação antes de seguir para a próxima seção.
