// Dados dos carros do site, na ordem em que aparecem lado a lado no hero.
// Valores da ficha técnica oficial de cada montadora (confira antes de publicar).

export type CarColor = {
  name: string;
  hex: string;
};

export type ModelCredit = {
  title: string; // nome do modelo no Sketchfab
  author: string;
  url: string;
};

// Número de destaque de cada carro, mostrado grande na seção "túnel de vento".
export type Highlight = {
  value: string; // "800"
  unit: string; // "kg"
  label: string; // o que o número significa
  text: string; // uma frase curta explicando
};

export type Car = {
  id: string;
  brand: string;
  name: string;
  wallName: string; // nome curto, escrito grande na parede da vaga do showroom
  engine: string;
  description: string; // uma frase curta para o painel do showroom
  wallColor: string; // cor da parede de luz atrás do carro no showroom
  powerCv: number; // potência em cv
  zeroToHundred: number; // 0 a 100 km/h, em segundos
  topSpeed: number; // velocidade máxima em km/h
  highlight: Highlight;
  colors: CarColor[]; // a primeira é a cor inicial
  model: string | null; // caminho do .glb, ou null para usar o placeholder
  credit: ModelCredit | null; // licença CC BY 4.0: o crédito precisa aparecer no site
};

export const cars: Car[] = [
  {
    id: "911-gt3",
    brand: "Porsche",
    name: "911 GT3",
    wallName: "911 GT3",
    engine: "4.0 boxer 6 cil. aspirado",
    description: "O motor de seis cilindros fica atrás do eixo traseiro e gira até 9.000 rpm, sem turbo.",
    wallColor: "#c9a227",
    powerCv: 510,
    zeroToHundred: 3.4,
    topSpeed: 311,
    highlight: {
      value: "9.000",
      unit: "rpm",
      label: "Giro máximo do motor",
      text: 'Seis cilindros aspirado, sem turbo. A asa "pescoço de cisne" é presa por cima e deixa o ar livre embaixo dela.',
    },
    colors: [
      { name: "Shark Blue", hex: "#1f5fae" },
      { name: "GT Silver", hex: "#a9acaf" },
      { name: "Guards Red", hex: "#c0141b" },
      { name: "Python Green", hex: "#5fa83a" },
    ],
    model: "/models/911-gt3.glb",
    credit: {
      title: "Porsche 911 GT3",
      author: "ChevroletSS",
      url: "https://sketchfab.com/3d-models/porsche-911-gt3-78d5c47ab2554c2592b7e499179a0792",
    },
  },
  {
    id: "senna",
    brand: "McLaren",
    name: "Senna",
    wallName: "SENNA",
    engine: "4.0 V8 biturbo",
    description: "Feito para a pista: a aerodinâmica ativa gera até 800 kg de pressão sobre o carro.",
    wallColor: "#ff7a00",
    powerCv: 800,
    zeroToHundred: 2.8,
    topSpeed: 335,
    highlight: {
      value: "800",
      unit: "kg",
      label: "Pressão aerodinâmica a 250 km/h",
      text: "A asa ativa e o difusor empurram o carro contra o chão com quase o peso de um carro popular.",
    },
    colors: [
      { name: "Glacier White", hex: "#e8e8e4" },
      { name: "Onyx Black", hex: "#0e0f10" },
      { name: "Silica White", hex: "#d9dcd9" },
      { name: "Vision Grey", hex: "#5d6166" },
    ],
    model: "/models/senna.glb",
    credit: {
      title: "mclaren-senna free",
      author: "techwithanass",
      url: "https://sketchfab.com/3d-models/mclaren-senna-free-a79094c48a684c0faf0c67276cc7fadd",
    },
  },
  {
    id: "sf90-xx",
    brand: "Ferrari",
    name: "SF90 XX Stradale",
    wallName: "SF90 XX",
    engine: "4.0 V8 biturbo + 3 elétricos",
    description: "Híbrido de 1.030 cv. É o primeiro Ferrari de rua com asa traseira fixa desde a F50.",
    wallColor: "#c8102e",
    powerCv: 1030,
    zeroToHundred: 2.3,
    topSpeed: 320,
    highlight: {
      value: "530",
      unit: "kg",
      label: "Pressão aerodinâmica a 250 km/h",
      text: "A asa traseira fixa e o fundo do carro trabalham juntos para colar o carro no chão nas curvas.",
    },
    colors: [
      { name: "Rosso Corsa", hex: "#b3100f" },
      { name: "Giallo Modena", hex: "#f2c200" },
      { name: "Nero Daytona", hex: "#111214" },
      { name: "Bianco Avus", hex: "#e9e9e6" },
    ],
    model: "/models/sf90.glb",
    credit: {
      title: "2023 Ferrari SF90 XX Stradale",
      author: "Ddiaz Design",
      url: "https://sketchfab.com/3d-models/2023-ferrari-sf90-xx-stradale-2c80c667232544649328cf3589921bcd",
    },
  },
  {
    id: "revuelto",
    brand: "Lamborghini",
    name: "Revuelto",
    wallName: "REVUELTO",
    engine: "6.5 V12 aspirado + 3 elétricos",
    description: "O V12 aspirado ganhou três motores elétricos: é o primeiro Lamborghini híbrido plug-in.",
    wallColor: "#6a2bd8",
    powerCv: 1015,
    zeroToHundred: 2.5,
    topSpeed: 350,
    highlight: {
      value: "1.015",
      unit: "cv",
      label: "Potência combinada",
      text: "V12 aspirado e três motores elétricos. A asa traseira ativa muda de posição conforme a velocidade.",
    },
    colors: [
      { name: "Arancio Apodis", hex: "#e2560f" },
      { name: "Nero Noctis", hex: "#0c0c0d" },
      { name: "Verde Mantis", hex: "#6fbf1f" },
      { name: "Bianco Monocerus", hex: "#ecebe6" },
    ],
    model: "/models/revuelto.glb",
    credit: {
      title: "Lamborghini Revuelto",
      author: "Anatolian Studios",
      url: "https://sketchfab.com/3d-models/lamborghini-revuelto-099b60042519463ead19ce054d479724",
    },
  },
  {
    id: "m4-csl",
    brand: "BMW",
    name: "M4 CSL",
    wallName: "M4 CSL",
    engine: "3.0 6 cil. em linha biturbo",
    description: "Cerca de 100 kg mais leve que o M4 Competition, com mais potência e ajuste de pista.",
    wallColor: "#1c69d4",
    powerCv: 550,
    zeroToHundred: 3.7,
    topSpeed: 307,
    highlight: {
      value: "100",
      unit: "kg a menos",
      label: "Que o M4 Competition",
      text: "Teto e bancos de fibra de carbono e menos isolamento. Mais leve, ele acelera, freia e contorna melhor.",
    },
    colors: [
      { name: "Frozen Brooklyn Grey", hex: "#6c7175" },
      { name: "Alpine White", hex: "#eeeeea" },
      { name: "Sapphire Black", hex: "#101113" },
      { name: "São Paulo Yellow", hex: "#f0c81e" },
    ],
    model: "/models/m4.glb",
    credit: {
      title: "BMW m4 CSL 2023",
      author: "Black Snow",
      url: "https://sketchfab.com/3d-models/bmw-m4-csl-2023-26d05968e63b4fc28205cbb9abb0ea41",
    },
  },
];
