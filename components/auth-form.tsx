"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function getNextPath() {
    const next = new URLSearchParams(window.location.search).get("next");
    return next && next.startsWith("/") && !next.startsWith("//") ? next : "/painel";
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) throw new Error("O sistema ainda não está conectado ao Supabase. Configure as variáveis de ambiente.");
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin + "/auth/callback" }
        });
        if (authError) throw authError;
        if (data.session) {
          router.push(getNextPath());
          router.refresh();
        } else {
          setMessage("Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre no painel. No ambiente de demonstração, você pode desativar a confirmação de e-mail em Authentication → Sign In / Providers → Email no Supabase.");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (authError) throw authError;
        router.push(getNextPath());
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível autenticar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration">
        <Link className="brand auth-brand" href="/"><span className="brand-mark">H</span><span><strong>horizonte</strong><small>IMÓVEIS</small></span></Link>
        <div className="auth-photo" />
        <div className="auth-quote"><span className="eyebrow eyebrow-light">GESTÃO IMOBILIÁRIA</span><h1>Seu negócio, organizado em um só lugar.</h1><p>Gerencie seus imóveis e mantenha sua vitrine sempre atualizada.</p></div>
      </div>
      <div className="auth-panel">
        <Link className="auth-back" href="/">← Voltar ao site</Link>
        <div className="auth-box">
          <span className="eyebrow">ÁREA EXCLUSIVA</span>
          <h2>{mode === "login" ? "Que bom ter você de volta." : "Vamos criar seu acesso."}</h2>
          <p>{mode === "login" ? "Entre com seu e-mail e senha para gerenciar os imóveis." : "Cadastre o primeiro acesso da sua imobiliária."}</p>
          <form onSubmit={submit} className="auth-form">
            {mode === "signup" ? <label className="form-label">Seu nome<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome e sobrenome" autoComplete="name" /></label> : null}
            <label className="form-label">E-mail<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@imobiliaria.com.br" autoComplete="email" /></label>
            <label className="form-label">Senha<input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 8 caracteres" autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
            {error ? <div className="form-error" role="alert">{error}</div> : null}
            {message ? <div className="form-success" role="status">{message}</div> : null}
            <button className="button button-dark auth-submit" disabled={busy}>{busy ? "Aguarde..." : mode === "login" ? "Entrar no painel →" : "Criar minha conta →"}</button>
          </form>
          <div className="auth-switch">{mode === "login" ? "Ainda não tem acesso?" : "Já possui uma conta?"} <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage(""); }}>{mode === "login" ? "Criar conta" : "Fazer login"}</button></div>
        </div>
        <div className="auth-legal">Acesso protegido · Imobiliária MVP</div>
      </div>
    </main>
  );
}