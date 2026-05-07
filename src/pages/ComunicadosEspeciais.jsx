import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";
import { apiFetch, apiDownload } from "../lib/api";

const whatsappUiMode = String(import.meta.env.VITE_WHATSAPP_UI_MODE || "full").trim().toLowerCase();
const whatsappReadOnly = ["readonly", "read-only", "cloud", "nuvem"].includes(whatsappUiMode);

export default function ComunicadosEspeciais() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const [motivo, setMotivo] = useState("all");
  const [whatsappFilter, setWhatsappFilter] = useState("all");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [total, setTotal] = useState(0);
  const [loteFileName, setLoteFileName] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [msg, setMsg] = useState("");
  const [phoneDrafts, setPhoneDrafts] = useState({});
  const [sendingId, setSendingId] = useState(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashboard, setDashboard] = useState({
    enviadoGlobal: 0,
    emailEntregue: 0,
    emailEntregueAberto: 0,
    totalLotes: 0,
    totalImotivada: 0,
    totalInadimplencia: 0,
  });

  const cellStyle = { whiteSpace: "nowrap", padding: "6px 8px" };
  const colCodigoStyle = { ...cellStyle, textAlign: "left" };
  const ellipsisStyle = {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  const allowCertByStatus = (statusRaw, statusCode, whatsappConsentStatus) => {
    if (String(whatsappConsentStatus || "").trim().toLowerCase() === "accepted") return true;
    if ([12, 13, 14].includes(Number(statusCode))) return true;
    const s = String(statusRaw || "")
      .trim()
      .toLowerCase();
    return ["delivery", "delivered", "open", "click", "entregue", "aberto", "clique"].includes(s);
  };

  const abbrev = (s, max) => {
    const v = (s ?? "").toString();
    if (v.length <= max) return v;
    return v.slice(0, Math.max(0, max - 1)) + "...";
  };

  const whatsappLabel = (r) => {
    const consent = String(r.WhatsAppConsentStatus || "").trim().toLowerCase();
    const status = String(r.WhatsAppStatus || "").trim().toLowerCase();
    const step = String(r.WhatsAppStep || "").trim().toLowerCase();
    const erro = String(r.WhatsAppErro || "").trim();

    if (erro) return "Erro";
    if (consent === "accepted") return "Aceito";
    if (["rejected", "not_accepted", "nao_aceito", "nao aceito"].includes(consent)) return "Nao aceito";
    if (consent) return r.WhatsAppConsentStatus;
    if (["details_sent", "privacy_sent", "letter_sent"].includes(step)) return "Enviado";
    if (["consent_requested", "started"].includes(step)) return "Aguardando aceite";
    if (status) return r.WhatsAppStatus;
    return "-";
  };
  const getMotivo = (cnpj) =>
    String(cnpj || "").trim() ? "Rescisao imotivada" : "Inadimplencia";

  async function loadDashboard(term0, motivo0 = motivo) {
    setLoadingDash(true);
    try {
      const term = (term0 ?? q).trim();
      const qs = new URLSearchParams({ motivo: motivo0 });
      if (term.length >= 2) qs.set("q", term);
      const data = await apiFetch(`/api/comunicados-especiais/dashboard?${qs.toString()}`);
      setDashboard({
        enviadoGlobal: Number(data?.enviadoGlobal || 0),
        emailEntregue: Number(data?.emailEntregue || 0),
        emailEntregueAberto: Number(data?.emailEntregueAberto || 0),
        totalLotes: Number(data?.totalLotes || 0),
        totalImotivada: Number(data?.totalImotivada || 0),
        totalInadimplencia: Number(data?.totalInadimplencia || 0),
      });
    } catch {
      setDashboard({
        enviadoGlobal: 0,
        emailEntregue: 0,
        emailEntregueAberto: 0,
        totalLotes: 0,
        totalImotivada: 0,
        totalInadimplencia: 0,
      });
    } finally {
      setLoadingDash(false);
    }
  }

  async function run(p = page, ps = pageSize, term0, motivo0 = motivo, whatsapp0 = whatsappFilter) {
    const term = (term0 ?? q).trim();
    if (term.length < 2 && whatsapp0 === "all") {
      setErr("Digite ao menos 2 caracteres ou selecione um filtro WhatsApp.");
      setRows([]);
      setTotal(0);
      setLoteFileName("");
      return;
    }

    setErr("");
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        q: term,
        motivo: motivo0,
        whatsapp: whatsapp0,
        page: String(p),
        pageSize: String(ps),
      });
      const data = await apiFetch(`/api/comunicados-especiais?${qs.toString()}`);
      const nextRows = data.items || [];
      setRows(nextRows);
      setPhoneDrafts(Object.fromEntries(nextRows.map((r) => [r.RegistroId, r.TelefoneWhatsapp || ""])));
      setTotal(Number(data.total || 0));
      setPage(Number(data.page || p));
      setPageSize(Number(data.pageSize || ps));

      if (data.items && data.items.length) {
        const names = Array.from(new Set(data.items.map((x) => x.FileName).filter(Boolean)));
        if (names.length === 1) setLoteFileName(names[0]);
        else setLoteFileName("");
      } else {
        setLoteFileName("");
      }
    } catch (e) {
      setErr(String(e?.message || "Falha ao buscar"));
      setRows([]);
      setTotal(0);
      setLoteFileName("");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initial = (sp.get("q") || "").trim();
    loadDashboard(initial, motivo);
    if (initial.length >= 2 || whatsappFilter !== "all") run(1, pageSize, initial, motivo, whatsappFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const term = q.trim();
    loadDashboard(term, motivo);
    if (term.length >= 2 || whatsappFilter !== "all") run(1, pageSize, term, motivo, whatsappFilter);
    else {
      setRows([]);
      setTotal(0);
      setLoteFileName("");
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motivo, whatsappFilter]);

  function onKeyDown(e) {
    if (e.key === "Enter") run(1, pageSize);
  }

  async function downloadPlanilha() {
    setErr("");
    setMsg("Preparando planilha...");
    try {
      const term = q.trim();
      const qs = new URLSearchParams({ motivo });
      if (term.length >= 2) qs.set("q", term);
      await apiDownload(`/api/comunicados-especiais/export?${qs.toString()}`, undefined, {
        onStatus: (s) => {
          if (s === "preparing") setMsg("Preparando planilha...");
          else if (s === "downloading") setMsg("Baixando planilha...");
          else if (s === "done") setMsg("Download iniciado");
        },
      });
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      setErr(String(e?.message || "Falha ao exportar planilha"));
      setMsg("");
    }
  }

  async function downloadCertificado(codigo) {
    const raw = (codigo ?? "").toString().trim();
    if (!raw) return;
    setErr("");
    setDownloadingId(raw);
    setMsg("Preparando arquivo... Aguarde");
    try {
      const qs = new URLSearchParams({ file: raw });
      await apiDownload(`/api/comunicados-especiais/certificado?${qs.toString()}`, undefined, {
        onStatus: (s) => {
          if (s === "preparing") setMsg("Preparando arquivo... Aguarde");
          else if (s === "downloading") setMsg("Baixando arquivo... Aguarde");
          else if (s === "done") setMsg("Download iniciado");
        },
      });
      setTimeout(() => setMsg(""), 2000);
    } catch (e) {
      setErr(String(e?.message || "Falha ao gerar certificado"));
      setMsg("");
    } finally {
      setDownloadingId(null);
    }
  }

  async function savePhone(row) {
    const id = row.RegistroId;
    if (!id) return;
    setErr("");
    setMsg("Salvando telefone...");
    try {
      const telefone = phoneDrafts[id] || "";
      const saved = await apiFetch(`/api/comunicados-especiais/${id}/whatsapp`, {
        method: "PUT",
        body: JSON.stringify({ telefone }),
      });
      setRows((prev) => prev.map((x) => x.RegistroId === id ? { ...x, TelefoneWhatsapp: saved.telefoneWhatsapp || "" } : x));
      setPhoneDrafts((prev) => ({ ...prev, [id]: saved.telefoneWhatsapp || "" }));
      setMsg("Telefone salvo");
      setTimeout(() => setMsg(""), 1800);
    } catch (e) {
      setErr(String(e?.message || "Falha ao salvar telefone"));
      setMsg("");
    }
  }

  async function sendWhatsApp(row) {
    const id = row.RegistroId;
    const telefone = (phoneDrafts[id] || row.TelefoneWhatsapp || "").trim();
    if (!telefone) {
      setErr("Informe um telefone antes de enviar o WhatsApp.");
      return;
    }

    setErr("");
    setMsg("Iniciando fluxo WhatsApp...");
    setSendingId(id);
    try {
      await apiFetch(`/api/comunicados-especiais/${id}/whatsapp/start`, {
        method: "POST",
        body: JSON.stringify({ telefone }),
      });
      setMsg("Pedido de aceite enviado");
      await run(page, pageSize);
      setTimeout(() => setMsg(""), 1800);
    } catch (e) {
      setErr(String(e?.message || "Falha ao iniciar WhatsApp"));
      setMsg("");
    } finally {
      setSendingId(null);
    }
  }

  const lastIndex = Math.max(1, Math.ceil((total || 0) / pageSize));

  return (
    <Shell showSearch={false}>
      <div className="page" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h1>Comunicados Especiais</h1>
          <button onClick={() => nav("/dashboard", { replace: true })}>{"<-"} Voltar ao Dashboard</button>
        </div>

        <div style={{ marginTop: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
            <div
              style={{
                flex: "1 1 220px",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 12,
                background: "#fff",
              }}
            >
              <div style={{ fontSize: 12, opacity: 0.7 }}>Enviado a Global</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>
                {loadingDash ? "..." : dashboard.enviadoGlobal.toLocaleString("pt-BR")}
              </div>
            </div>

            <div
              style={{
                flex: "1 1 220px",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 12,
                background: "#fff",
              }}
            >
              <div style={{ fontSize: 12, opacity: 0.7 }}>E-mail entregue</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>
                {loadingDash ? "..." : dashboard.emailEntregue.toLocaleString("pt-BR")}
              </div>
            </div>

            <div
              style={{
                flex: "1 1 220px",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 12,
                background: "#fff",
              }}
            >
              <div style={{ fontSize: 12, opacity: 0.7 }}>E-mail entregue e aberto</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>
                {loadingDash ? "..." : dashboard.emailEntregueAberto.toLocaleString("pt-BR")}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Lotes no painel: <strong>{dashboard.totalLotes.toLocaleString("pt-BR")}</strong>
            </div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Rescisao imotivada: <strong>{dashboard.totalImotivada.toLocaleString("pt-BR")}</strong>
            </div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Inadimplencia: <strong>{dashboard.totalInadimplencia.toLocaleString("pt-BR")}</strong>
            </div>
            <label style={{ fontSize: 12, opacity: 0.8 }}>Motivo:</label>
            <select
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #ddd" }}
            >
              <option value="all">Todos</option>
              <option value="imotivada">Rescisao imotivada</option>
              <option value="inadimplencia">Inadimplencia</option>
            </select>
            <label style={{ fontSize: 12, opacity: 0.8 }}>WhatsApp:</label>
            <select
              value={whatsappFilter}
              onChange={(e) => {
                setWhatsappFilter(e.target.value);
                setPage(1);
              }}
              style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #ddd" }}
            >
              <option value="all">Todos</option>
              <option value="with">Com WhatsApp</option>
              <option value="pending">Aguardando aceite</option>
              <option value="accepted">Aceito</option>
              <option value="rejected">Nao aceito</option>
              <option value="error">Erro</option>
            </select>
          </div>
        </div>

        {err && (
          <div style={{ marginBottom: 12, color: "#c0392b" }}>
            <strong>Erro:</strong> {err}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <button
            onClick={downloadPlanilha}
            style={{
              background: "#0f5adf",
              color: "#fff",
              border: "1px solid #0f5adf",
              borderRadius: 8,
              padding: "10px 14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Download de planilha completa com todos os envios
          </button>
        </div>

        <div
          style={{
            borderTop: "1px solid #e5e7eb",
            paddingTop: 12,
            marginTop: 4,
            marginBottom: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16 }}>Buscas</h2>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <input
            placeholder="Lote/arquivo, hash, CNPJ, telefone, empresa ou e-mail"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            onKeyDown={onKeyDown}
            style={{
              flex: "1 1 360px",
              minWidth: 260,
              padding: 8,
              border: "1px solid #ddd",
              borderRadius: 6,
            }}
          />
          <button onClick={() => run(1, pageSize)} disabled={loading}>
            {loading ? "Buscando..." : "Buscar"}
          </button>
        </div>

        {loteFileName && (
          <div style={{ marginBottom: 8, fontSize: 12, opacity: 0.8 }}>
            Resultados do arquivo: <strong>{loteFileName}</strong>
          </div>
        )}

        {msg && (
          <div style={{ marginBottom: 8 }}>
            <span
              style={{
                background: "#f39c12",
                color: "#fff",
                padding: "4px 10px",
                borderRadius: 8,
                fontSize: 12,
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              {msg}
            </span>
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table className="files-table ce-table" style={{ width: "100%", fontSize: 10, tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: 90 }} />
              <col style={{ width: 220 }} />
              <col style={{ width: 260 }} />
              <col style={{ width: 140 }} />
              <col style={{ width: 220 }} />
              <col style={{ width: 180 }} />
              <col style={{ width: 140 }} />
              {whatsappReadOnly ? (
                <col style={{ width: 150 }} />
              ) : (
                <>
                  <col style={{ width: 260 }} />
                  <col style={{ width: 160 }} />
                </>
              )}
            </colgroup>
            <thead>
              <tr>
                <th style={cellStyle}>Lote</th>
                <th style={colCodigoStyle}>Codigo</th>
                <th style={cellStyle}>Empresa</th>
                <th style={cellStyle}>CNPJ</th>
                <th style={cellStyle}>Email</th>
                <th style={cellStyle}>Status</th>
                <th style={cellStyle}>Motivo</th>
                {whatsappReadOnly ? (
                  <th style={cellStyle}>WhatsApp</th>
                ) : (
                  <>
                    <th style={cellStyle}>WhatsApp</th>
                    <th style={cellStyle}>Status WhatsApp</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={cellStyle}>{r.LoteId}</td>
                  <td style={colCodigoStyle}>{r.Codigo}</td>
                  <td style={{ ...cellStyle, ...ellipsisStyle, maxWidth: 180 }} title={r.NomeEmpresa}>
                    {abbrev(r.NomeEmpresa, 28)}
                  </td>
                  <td style={cellStyle}>{r.Cnpj}</td>
                  <td style={{ ...cellStyle, ...ellipsisStyle, maxWidth: 190 }} title={r.Email}>
                    {r.Email}
                  </td>
                  <td style={{ ...cellStyle, whiteSpace: "normal" }}>
                    {r.Status}
                    {allowCertByStatus(r.Status, r.StatusEnvio, r.WhatsAppConsentStatus) && (
                      <button
                        onClick={() => downloadCertificado(r.Codigo)}
                        disabled={downloadingId === r.Codigo}
                        className="btn btn-blue btn-sm"
                        style={{ marginLeft: 6, marginTop: 4 }}
                      >
                        Certificado
                      </button>
                    )}
                  </td>
                  <td style={cellStyle}>{getMotivo(r.Cnpj)}</td>
                  {whatsappReadOnly ? (
                    <td style={{ ...cellStyle, whiteSpace: "normal" }} title={r.WhatsAppErro || r.WhatsAppLastInboundText || ""}>
                      {whatsappLabel(r)}
                    </td>
                  ) : (
                    <>
                      <td style={cellStyle}>
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            value={phoneDrafts[r.RegistroId] ?? ""}
                            onChange={(e) => setPhoneDrafts((prev) => ({ ...prev, [r.RegistroId]: e.target.value }))}
                            placeholder="55DDDNUMERO"
                            style={{ width: 118, padding: 6, border: "1px solid #ddd", borderRadius: 6 }}
                          />
                          <button onClick={() => savePhone(r)} style={{ padding: "6px 8px" }}>Salvar</button>
                          <button
                            onClick={() => sendWhatsApp(r)}
                            disabled={sendingId === r.RegistroId}
                            style={{ padding: "6px 8px" }}
                          >
                            {sendingId === r.RegistroId ? "..." : "Iniciar"}
                          </button>
                        </div>
                      </td>
                      <td style={{ ...cellStyle, whiteSpace: "normal" }} title={r.WhatsAppErro || ""}>
                        {r.WhatsAppConsentStatus || r.WhatsAppStatus || "-"}
                        {r.WhatsAppStep ? (
                          <div style={{ fontSize: 11, opacity: 0.7 }}>{r.WhatsAppStep}</div>
                        ) : null}
                        {r.WhatsAppLastInboundText ? (
                          <div style={{ fontSize: 11, opacity: 0.7 }} title={r.WhatsAppLastInboundText}>
                            Resp.: {abbrev(r.WhatsAppLastInboundText, 24)}
                          </div>
                        ) : null}
                        {r.WhatsAppUpdatedAtUtc ? (
                          <div style={{ fontSize: 11, opacity: 0.7 }}>
                            {new Date(r.WhatsAppUpdatedAtUtc).toLocaleString("pt-BR")}
                          </div>
                        ) : null}
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={whatsappReadOnly ? 8 : 9} style={{ textAlign: "center", opacity: 0.7 }}>
                    {loading ? "Carregando..." : "Sem dados"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, gap: 12 }}>
          <div>
            {total > 0 && (
              <small>
                Mostrando {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} de {total}
              </small>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label style={{ fontSize: 12, opacity: 0.8 }}>Por pagina:</label>
            <select
              value={pageSize}
              onChange={(e) => {
                const ps = parseInt(e.target.value, 10);
                setPageSize(ps);
                setPage(1);
                run(1, ps);
              }}
            >
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
            <button
              onClick={() => {
                const p = Math.max(1, page - 1);
                setPage(p);
                run(p, pageSize);
              }}
              disabled={page <= 1 || loading}
            >
              Anterior
            </button>
            <span style={{ minWidth: 90, textAlign: "center" }}>
              Pagina {page} / {lastIndex}
            </span>
            <button
              onClick={() => {
                const p = Math.min(lastIndex, page + 1);
                setPage(p);
                run(p, pageSize);
              }}
              disabled={page >= lastIndex || loading}
            >
              Proxima
            </button>
          </div>
        </div>

      </div>
    </Shell>
  );
}





