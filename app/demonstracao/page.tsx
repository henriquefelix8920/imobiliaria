import type { Metadata } from "next";
import PublicShowcase from "@/components/public-showcase";

export const metadata: Metadata = {
  title: "Demonstração | Horizonte Imóveis",
  description: "Vitrine ilustrativa de imóveis para demonstração da plataforma imobiliária."
};

export default function DemonstrationPage() {
  return <PublicShowcase demoMode />;
}
