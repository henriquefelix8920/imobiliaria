import AuthForm from "@/components/auth-form";

export const metadata = {
  title: "Acessar painel | Imobiliária",
  robots: { index: false, follow: false }
};

export default function LoginPage() {
  return <AuthForm />;
}