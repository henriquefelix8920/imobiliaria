import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PropertyDetail from "@/components/property-detail";
import { demoCompany, demoProperties } from "@/lib/demo-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const property = demoProperties.find((item) => item.slug === slug);
  return {
    title: property ? property.title + " | Demonstração Horizonte Imóveis" : "Imóvel não encontrado",
    description: property?.description ?? "Imóvel ilustrativo da demonstração."
  };
}

export default async function DemonstrationPropertyPage({ params }: Props) {
  const { slug } = await params;
  const property = demoProperties.find((item) => item.slug === slug);
  if (!property) notFound();

  return <PropertyDetail property={property} company={demoCompany} homeHref="/demonstracao" />;
}
