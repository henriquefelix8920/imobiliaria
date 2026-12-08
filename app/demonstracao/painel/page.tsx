import type { Metadata } from "next";
import DemoAdminDashboard from "@/components/demo-admin-dashboard";

export const metadata: Metadata = {
  title: "Painel demonstrativo | Horizonte Imóveis",
  description: "Demonstração do painel administrativo da plataforma imobiliária."
};

export default function DemonstrationAdminPage() {
  return <DemoAdminDashboard />;
}
