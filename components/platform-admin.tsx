"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Tenant = {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
  created_at: string;
  domains: { domain: string; verified_at: string | null; is_primary: boolean }[];
  ownerCount: number;
  memberCount: number;
  propertyCount: number;
};

const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function PlatformAdmin({ email }: { email: string }) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [domain, setDomain] = useState("");
  const [ownerEmails, setOwnerEmails] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/platform/tenants", { cache: "no-store" });
      const result = await response.json() as { tenants?: Tenant[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível carregar os clientes.");
      setTenants(result.tenants ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar os clientes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const activeCount = useMemo(() => tenants.filter((tenant) => tenant.status === "active").length, [tenants]);
  const propertyCount = useMemo(() => tenants.reduce((total, tenant) => total + tenant.propertyCount, 0), [tenants]);

  async function createTenant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/platform/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug: slugify(name), ownerEmail, whatsapp, domain })
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível cadastrar a imobiliária.");
      setNotice(result.message || "Imobiliária cadastrada.");
      setName("");
      setOwnerEmail("");
      setWhatsapp("");
      setDomain("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao cadastrar a imobiliária.");
    } finally {
      setBusy(false);
    }
  }

  async function inviteOwner(tenantId: string) {
    const emailValue = (ownerEmails[tenantId] ?? "").trim().toLowerCase();
    if (!emailValue) {
      setError("Informe o e-mail do proprietário.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/platform/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "invite_owner", tenantId, ownerEmail: emailValue })
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível vincular o proprietário.");
      setNotice(result.message || "Responsável vinculado.");
      setOwnerEmails((current) => ({ ...current, [tenantId]: "" }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao vincular o proprietário.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(tenant: Tenant) {
    const status = tenant.status === "active" ? "suspended" : "active";
    const action = status === "suspended" ? "suspender" : "reativar";
    if (!window.confirm("Deseja " + action + " a imobiliária " + tenant.name + "?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/platform/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId: tenant.id, status })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível atualizar a imobiliária.");
      setNotice(status === "active" ? "Imobiliária reativada." : "Imobiliária suspensa.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao atualizar o status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="platform-admin-page">
      <header className="platform-admin-header">
        <Link className="brand" href="/"><span className="brand-mark">H</span><span><strong>horizonte</strong><small>ADMINISTRAÇÃO DA PLATAFORMA</small></span></Link>
        <div className="platform-admin-user"><span>{email}</span><Link href="/painel">Painel da imobiliária ↗</Link></div>
      </header>

      <div className="platform-admin-content">
        <div className="platform-admin-intro">
          <div><span className="eyebrow">ÁREA EXCLUSIVA DO OPERADOR</span><h1>Central de imobiliárias</h1><p>Cadastre clientes, acompanhe os domínios e mantenha cada operação organizada.</p></div>
          <span className="platform-admin-secure">Acesso administrativo protegido</span>
        </div>

        <section className="platform-admin-stats">
          <article><span>Imobiliárias cadastradas</span><strong>{tenants.length.toString().padStart(2, "0")}</strong></article>
          <article><span>Ativas</span><strong>{activeCount.toString().padStart(2, "0")}</strong></article>
          <article><span>Imóveis no sistema</span><strong>{propertyCount.toString().padStart(2, "0")}</strong></article>
        </section>

        {error ? <div className="platform-admin-message is-error" role="alert">{error}</div> : null}
        {notice ? <div className="platform-admin-message is-success" role="status">{notice}</div> : null}

        <section className="platform-admin-card">
          <div className="platform-admin-section-heading"><div><span className="eyebrow">NOVO CLIENTE</span><h2>Cadastrar imobiliária</h2><p>O domínio pode ser incluído agora e conectado ao site na etapa de DNS.</p></div></div>
          <form className="platform-admin-form" onSubmit={createTenant}>
            <label>Nome da imobiliária<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Imobiliária Sol Nascente" /></label>
            <label>E-mail do proprietário <span className="optional-label">opcional</span><input type="email" value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} placeholder="proprietario@imobiliaria.com.br" /></label>
            <label>WhatsApp <span className="optional-label">opcional</span><input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="(34) 99999-9999" /></label>
            <label>Domínio próprio <span className="optional-label">opcional</span><input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="www.imobiliaria.com.br" /></label>
            <div className="platform-admin-form-footer"><span>Sem e-mail, a empresa fica cadastrada aguardando um responsável.</span><button className="button button-dark" disabled={busy || !name.trim()}>{busy ? "Salvando..." : "Cadastrar imobiliária +"}</button></div>
          </form>
        </section>

        <section className="platform-admin-card">
          <div className="platform-admin-section-heading"><div><span className="eyebrow">CARTEIRA DE CLIENTES</span><h2>Imobiliárias da plataforma</h2><p>Cada empresa tem cadastro, usuários, imóveis e domínio próprios.</p></div><button className="platform-admin-refresh" onClick={() => void load()} disabled={loading || busy}>↻ Atualizar</button></div>
          {loading ? <div className="platform-admin-empty">Carregando imobiliárias...</div> : tenants.length === 0 ? <div className="platform-admin-empty">Nenhuma imobiliária cadastrada ainda.</div> : (
            <div className="platform-admin-table-wrap">
              <table className="platform-admin-table">
                <thead><tr><th>Imobiliária</th><th>Domínio</th><th>Responsável</th><th>Imóveis</th><th>Status</th><th>Ação</th></tr></thead>
                <tbody>
                  {tenants.map((tenant) => (
                    <tr key={tenant.id}>
                      <td><strong>{tenant.name}</strong><small>/{tenant.slug}</small></td>
                      <td>{tenant.domains.length ? tenant.domains.map((item) => <span className="platform-admin-domain" key={item.domain}>{item.domain}<small>{item.verified_at ? "Conectado" : "Aguardando DNS"}</small></span>) : <span className="platform-admin-muted">Não vinculado</span>}</td>
                      <td>{tenant.ownerCount > 0 ? <span className="platform-admin-owner">{tenant.ownerCount} proprietário(s)</span> : <div className="platform-admin-invite"><input type="email" value={ownerEmails[tenant.id] ?? ""} onChange={(event) => setOwnerEmails((current) => ({ ...current, [tenant.id]: event.target.value }))} placeholder="E-mail do responsável" /><button onClick={() => void inviteOwner(tenant.id)} disabled={busy}>Convidar</button></div>}</td>
                      <td><strong>{tenant.propertyCount}</strong></td>
                      <td><span className={tenant.status === "active" ? "platform-admin-status is-active" : "platform-admin-status is-suspended"}>{tenant.status === "active" ? "Ativa" : "Suspensa"}</span></td>
                      <td><button className="platform-admin-action" onClick={() => void changeStatus(tenant)} disabled={busy}>{tenant.status === "active" ? "Suspender" : "Reativar"}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="platform-admin-footnote">O cadastro do domínio nesta central apenas reserva o endereço para a imobiliária. A conexão DNS e a validação HTTPS são etapas próprias antes de publicar a vitrine daquele cliente.</p>
      </div>
    </main>
  );
}
