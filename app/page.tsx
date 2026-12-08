import PublicShowcase from "@/components/public-showcase";

export default function HomePage() {
  // Vercel branch previews are demonstration environments. Keep their
  // sample catalogue isolated from whichever tenant owns the preview hostname.
  const demoMode = process.env.VERCEL_ENV === "preview";
  return <PublicShowcase demoMode={demoMode} />;
}