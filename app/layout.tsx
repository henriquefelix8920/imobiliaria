import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Horizonte Imóveis | Encontre seu próximo endereço",
  description: "Encontre casas, apartamentos e imóveis para alugar ou comprar.",
  applicationName: "Imobiliária"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}