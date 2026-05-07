import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { API_BASE, apiFetch, apiDownload } from "../lib/api";
import Shell from "../components/Shell";

const statusMapFallback = { 12: "Entregue", 13: "Clique", 14: "Aberto" };

export default function BuscaPage() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [lastReq, setLastReq] = useState("");
  const [msg, setMsg] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all"); // all | obrigacao | notificacao

  async function tryEndpoints(term) {
    const candidates = [
      `/api/relatorios?q=${encodeURIComponent(term)}`,
      `/api/emails/busca?q=${encodeURIComponent(term)}`,
    ];
    let lastError = "";
    for (const url of candidates) {
      try {
        setLastReq(`${API_BASE || "(same-origin)"}${url}`);
        const data = await apiFetch(url);
        return Array.isArray(data) ? data : [];
      } catch (e) {
        lastError = String(e?.message || "");
      }
    }
    throw new Error(lastError || "Nenhum endpoint /api respondeu");
  }

  async function run(term0) {
    const term = (term0 ?? q).trim();
    if (term.length < 2) {
      setErr("Digite ao menos 2 caracteres.");
      setRows([]);
      return;
    }
    setErr(""); setLoading(true); setRows([]);
    try {
      const data = await tryEndpoints(term);
      setRows(data);
    } catch (e) {
      console.error(e);
      setErr(String(e?.message || "Erro desconhecido"));
    } finally { setLoading(false); }
  }

  useEffect(() => {
    const initial = (sp.get("q") || "").trim();
    if (initial.length >= 2) run(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onKeyDown(e) { if (e.key === "Enter") run(); }

  function isNotification(xid) {
    return /^N\d+/i.test(String(xid || "").trim());
  }

  function exportCsv() {
    if (!filteredRows.length) return;
    const headers = [
      "Obrigação/Notificacao","Envio","Vencimento","Status","Matricula","Nome","Email","Arquivo","Quant","Empresa"
    ];
    const lines = [headers.join(";")];

    filteredRows.forEach(r => {
      const status = (r.StatusNome?.trim?.() || r.Expr1?.trim?.() || statusMapFallback[r.StatusEnvio] || r.StatusEnvio);
      const vals = [
        r.X_Id_Message, r.dtEnvio, r.dtVencimento, status, r.codigo, r.nome, r.email,
        r.Arquivo_Nome, r.Arquivo_Quant, r.Cliente_NickName
      ].map(v => (v ?? "").toString().replace(/[\r\n;]/g, " "));
      lines.push(vals.join(";"));
    });

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `busca_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  }

  const filteredRows = rows.filter(r => {
    if (typeFilter === "notificacao") return isNotification(r.X_Id_Message);
    if (typeFilter === "obrigacao") return !isNotification(r.X_Id_Message);
    return true;
  });
  const empty = !loading && !filteredRows.length && q.trim().length >= 2;
  const showCertColumn = filteredRows.some(r => isNotification(r.X_Id_Message));
  const allowCertByStatus = (statusRaw, statusCode) => {
    if ([12, 13, 14].includes(Number(statusCode))) return true;
    const s = String(statusRaw || "").trim().toLowerCase();
    return ["delivery", "delivered", "open", "click", "entregue", "aberto", "clique"].includes(s);
  };

  return (
    <Shell showSearch={false}>
      <div className="page" style={{ padding: 20 }}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
          <h1>Busca</h1>
          <button onClick={()=>nav("/dashboard",{replace:true})}>← Voltar ao Dashboard</button>
        </div>

        <div style={{ marginBottom: 8, fontSize: 12, opacity: .7 }}>
          API_BASE: <code>{API_BASE || "(same-origin)"}</code>
        </div>
        <div style={{ marginBottom: 8, fontSize: 12, opacity: .7 }}>
          Última requisição: <code>{lastReq}</code>
        </div>

        <div style={{ display:'flex', gap: 8, marginBottom: 12 }}>
          <input
            value={q}
            onChange={(e)=> setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Obrigação/Notificação (ex.: N7527001), X_Id, código, e-mail..."
            style={{ flex: 1, padding: 8, border: '1px solid #ddd', borderRadius: 6 }}
          />
          <button onClick={()=>run()} disabled={loading}>
            {loading ? "Buscando..." : "Buscar"}
          </button>
          <button onClick={exportCsv} disabled={!filteredRows.length}>
            Exportar CSV
          </button>
        </div>
        <div style={{ display:'flex', gap: 8, marginBottom: 12 }}>
          <button className={`filter-btn ${typeFilter === "all" ? "active" : ""}`} onClick={()=>setTypeFilter("all")}>
            Todos
          </button>
          <button className={`filter-btn ${typeFilter === "obrigacao" ? "active" : ""}`} onClick={()=>setTypeFilter("obrigacao")}>
            Apenas obrigação
          </button>
          <button className={`filter-btn ${typeFilter === "notificacao" ? "active" : ""}`} onClick={()=>setTypeFilter("notificacao")}>
            Apenas notificação
          </button>
        </div>
        {msg && (
          <div style={{ marginTop: -8, marginBottom: 8 }}>
            <span style={{
              background: '#f39c12',
              color: '#fff',
              padding: '4px 10px',
              borderRadius: 8,
              fontSize: 12,
              display: 'inline-flex',
              alignItems: 'center'
            }}>{msg}</span>
          </div>
        )}

        {err && (
          <div style={{ marginBottom: 12, color: "#c0392b" }}>
            <strong>Erro:</strong> {err}
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table
            className="files-table"
            style={{ width: "100%", borderCollapse: "collapse", ...(showCertColumn ? { fontSize: 12, whiteSpace: 'nowrap' } : {}) }}
          >
            <thead>
              <tr>
                {showCertColumn && <th>Certificado</th>}
                <th>Obrigação/Notificação</th><th>Envio</th><th>Vencimento</th><th>Status</th>
                <th>Código</th><th>Nome</th><th>E-mail</th><th>Arquivo</th><th>Qtd.Arquivo</th><th>Empresa</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r, i) => {
                const status = (r.StatusNome?.trim?.() || r.Expr1?.trim?.() || statusMapFallback[r.StatusEnvio] || r.StatusEnvio);
                const isNotif = isNotification(r.X_Id_Message);
                const canShowCert = isNotif && allowCertByStatus(status, r.StatusEnvio);
                return (
                  <tr key={i}>
                    {showCertColumn && (
                      <td>
                        {canShowCert && (
                          <button
                            className="btn btn-blue btn-sm"
                            disabled={downloading || !((r.X_Id_Message ?? "").toString().trim())}
                            onClick={async ()=>{
                              const raw = (r.X_Id_Message ?? "").toString().trim();
                              const notif = raw.replace(/[^0-9]/g, "") || raw;
                              try {
                                setMsg('Preparando arquivo... Aguarde');
                                setDownloading(true);
                                await apiDownload(`/api/notificacoes/certificado?notif=${encodeURIComponent(notif)}`, undefined, {
                                  method: 'POST',
                                  onStatus: (s)=>{
                                    if (s==='preparing') setMsg('Preparando arquivo... Aguarde');
                                    else if (s==='downloading') setMsg('Baixando arquivo... Aguarde');
                                    else if (s==='done') setMsg('Download iniciado');
                                  }
                                });
                                setTimeout(()=> setMsg(''), 2000);
                              } catch(e){
                                setMsg(e?.message || 'Falha ao baixar');
                              } finally {
                                setDownloading(false);
                              }
                            }}
                          >Certificado</button>
                        )}
                      </td>
                    )}
                    <td>
                      {r.X_Id_Message}
                    </td>
                    <td>{r.dtEnvio ? new Date(r.dtEnvio).toLocaleString('pt-BR') : "-"}</td>
                    <td>{r.dtVencimento ? new Date(r.dtVencimento).toLocaleDateString('pt-BR') : "-"}</td>
                    <td>{status}</td>
                    <td>{r.codigo}</td>
                    <td>{r.nome}</td>
                    <td>{r.email}</td>
                    <td>{r.Arquivo_Nome}</td>
                    <td>{r.Arquivo_Quant}</td>
                    <td>{r.Cliente_NickName}</td>
                  </tr>
                );
              })}
              {empty && (
                <tr>
                  <td colSpan={showCertColumn ? 11 : 10} style={{ textAlign:'center', opacity:.7, padding: 12 }}>
                    Nenhum resultado para “{q}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}





