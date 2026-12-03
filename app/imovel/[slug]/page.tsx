import PropertyRouteClient from "@/components/property-route-client";

export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PropertyRouteClient slug={slug} />;
}