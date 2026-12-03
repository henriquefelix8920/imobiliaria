import { notFound } from "next/navigation";
import PropertyDetail from "@/components/property-detail";
import { demoProperties } from "@/lib/demo-data";

export function generateStaticParams() {
  return demoProperties.map((property) => ({ slug: property.slug }));
}

export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const property = demoProperties.find((item) => item.slug === slug);
  if (!property) notFound();
  return <PropertyDetail property={property} />;
}