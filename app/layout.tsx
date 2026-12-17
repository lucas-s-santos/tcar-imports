import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Archivo variável: o mesmo arquivo tem peso (wght) e largura (wdth).
// Os títulos usam a versão larga (font-stretch 125%).
const archivo = localFont({
  src: "./archivo-variable.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const metadata: Metadata = {
  title: "TCAR Imports · Conceito",
  description:
    "Redesign conceito não oficial da TCAR Imports, feito por Lucas Silva. Showroom 3D de supercarros.",
};

export const viewport: Viewport = {
  themeColor: "#07080a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
