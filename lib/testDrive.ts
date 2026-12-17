import type { Car } from "./cars";

// Test drive VIP: só demonstração. Nada é enviado para lugar nenhum;
// o único caminho "de verdade" é o botão do WhatsApp, que abre a conversa
// com a mensagem pronta (a pessoa decide se envia).

const WHATSAPP_NUMBER = "5535988862172"; // (35) 98886-2172, com o código do Brasil (55)

export const TIMES = ["10h", "14h", "17h"];

export type Day = { date: Date; weekday: string; day: string; long: string };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Os próximos 7 dias, a partir de amanhã.
export function nextDays(count = 7): Day[] {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index + 1);
    return {
      date,
      weekday: date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""), // "qua"
      day: String(date.getDate()), // "18"
      long: capitalize(date.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })), // "Quarta-feira, 18 de dezembro"
    };
  });
}

export type Booking = {
  car: Car;
  color: string;
  name: string;
  day: Day;
  time: string;
};

// Link do WhatsApp com a mensagem já escrita.
export function whatsappLink({ car, color, name, day, time }: Booking) {
  const message =
    `Olá! Vi o site conceito da TCAR e quero agendar um test drive do ${car.brand} ${car.name} (${color}) ` +
    `no dia ${day.date.toLocaleDateString("pt-BR")}, às ${time}. Meu nome é ${name.trim()}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

// Código do passe: letras e números tirados do nome + carro (sempre o mesmo para os mesmos dados).
export function passCode(booking: Booking) {
  const text = `${booking.name}${booking.car.id}${booking.day.day}${booking.time}`;
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `TC-${hash.toString(36).toUpperCase().padStart(6, "0").slice(0, 6)}`;
}
