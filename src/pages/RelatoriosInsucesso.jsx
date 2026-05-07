import React, { useEffect, useState } from "react";
import { apiFetch, API_BASE, apiDownload } from "../lib/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";

export default function RelatoriosInsucesso() {
  const nav = useNavigate();
  const [sp] = useSearchParams();

  const [from, setFrom] = useState(() => new Date(new Date().setDate(new Date().getDate() - 6)).toISOString().slice(0,10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0,10));
  const [empresaId, setEmpresaId] = useState(""); // opcional (admin)
  const [clienteMap, setClienteMap] = useState({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const sf = sp.get('from');
    const st = sp.get('to');
    const se = sp.get('empresaId');
    if (sf) setFrom(sf);
    if (st) setTo(st);
    if (se) setEmpresaId(se);
  }, [sp]);

  async function run(p = page, ps = pageSize) {
    setLoading(true); setErr("");
    try {
      const qs = new URLSearchParams({ from, to, page: String(p), pageSize: String(ps) });
      if (empresaId) qs.set('empresaId', String(empresaId));
      const data = await apiFetch(`/api/relatorios/insucesso-sp?` + qs.toString());
      setItems(data.items || []);
      setTotal(Number(data.total || 0));
      setPage(Number(data.page || p));
      setPageSize(Number(data.pageSize || ps));
    } catch (e) {
      setErr(String(e?.message || 'Falha ao carregar'));
      setItems([]); setTotal(0);
    } finally { setLoading(false); }
  }

  useEffect(() => { run(1, pageSize); }, [from, to, empresaId]); // eslint-disable-line

  useEffect(() => {
    (async () => {
      try {
        const list = await apiFetch('/api/clientes/map');
        const dict = {};
        for (const r of list || []) {
          const id = r.Id ?? r.Cliente_Id ?? r.id;
          const nome = r.Nome ?? r.Cliente_NickName ?? r.nome;
          if (id != null) dict[id] = nome || String(id);
        }
        setClienteMap(dict);
      } catch {}
    })();
  }, []);

  const lastIndex = Math.max(1, Math.ceil((total || 0) / pageSize));


  return (
    <Shell showSearch={false}>
      <div className="page" style={{ padding: 20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h1>Relatório de Insucessos</h1>
          <button onClick={() => nav('/dashboard', { replace: true })}>Voltar ao Monitoramento</button>
        </div>

        {empresaId && (
          <div style={{ marginTop: 4, fontSize: 12, opacity: .8 }}>Operadora: {clienteMap[empresaId] || empresaId}</div>
        )}
        <div style={{ display:'flex', gap:8, margin:'8px 0 8px', alignItems:'center' }}>
          <input type="date" value={from} onChange={(e)=> setFrom(e.target.value)} />
          <input type="date" value={to} onChange={(e)=> setTo(e.target.value)} />
          <input placeholder="Operadora (ID opcional)" value={empresaId} onChange={(e)=>{ setEmpresaId(e.target.value); setPage(1); }} style={{ width: 220, padding: 8, border:'1px solid #ddd', borderRadius:6 }} />
          <button onClick={()=> run(1, pageSize)} disabled={loading}>{loading? 'Carregando...' : 'Filtrar'}</button>
          <button disabled={downloading} onClick={async ()=>{
            try{
              const qs = new URLSearchParams({ from, to });
              if (empresaId) qs.set('empresaId', empresaId);
              setMsg('Preparando arquivo... Aguarde'); setDownloading(true);
              await apiDownload(`/api/relatorios/insucesso/export?${qs.toString()}`, `insucessos_${from}_${to}.csv`, {
                onStatus: (s)=>{
                  if (s==='preparing') setMsg('Preparando arquivo... Aguarde');
                  else if (s==='downloading') setMsg('Baixando arquivo... Aguarde');
                  else if (s==='done') setMsg('Download iniciado');
                }
              });
              setTimeout(()=> setMsg(''), 2000);
            }catch(e){ setMsg(e?.message || 'Falha ao exportar CSV'); }
            finally { setDownloading(false); }
          }}>Baixar CSV</button>
          {msg && (
            <span style={{
              marginLeft: 12,
              background: '#f39c12',
              color: '#fff',
              padding: '4px 10px',
              borderRadius: 8,
              fontSize: 12,
              display: 'inline-flex',
              alignItems: 'center'
            }}>{msg}</span>
          )}
        </div>

        {err && <div style={{ color:'#c0392b', marginBottom: 8 }}><strong>Erro:</strong> {err}</div>}

        <div style={{ overflowX:'auto' }}>
          <table className="files-table" style={{ width:'100%', fontSize: 12 }}>
            <thead>
              <tr>
                <th>Obrigação/Notificação</th>
                <th>Envio</th>
                <th>Vencimento</th>
                <th>Status</th>
                <th>Código</th>
                <th>Nome</th>
                <th>Email</th>
                <th>Arquivo</th>
                <th>Qtd.Arquivo</th>
                <th>Empresa</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r, i) => (
                <tr key={i} style={{ whiteSpace:'nowrap' }}>
                  <td>{r.X_Id_Message}</td>
                  <td>{r.dtEnvio ? new Date(r.dtEnvio).toLocaleString('pt-BR') : '-'}</td>
                  <td>{r.dtVencimento ? new Date(r.dtVencimento).toLocaleDateString('pt-BR') : '-'}</td>
                  <td>{mapStatus(r.StatusEnvio)}</td>
                  <td>{r.codigo}</td>
                  <td>{r.nome}</td>
                  <td>{r.email}</td>
                  <td>{r.Arquivo_Nome}</td>
                  <td>{r.Arquivo_Quant}</td>
                  <td>{r.Cliente_NickName}</td>
                </tr>
              ))}
              {!items.length && (
                <tr><td colSpan={10} style={{ textAlign:'center', opacity:.7 }}>{loading? 'Carregando...' : 'Sem dados'}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop: 12 }}>
          <div>
            {total > 0 && (
              <small>Mostrando {(page-1)*pageSize+1} - {Math.min(page*pageSize, total)} de {total}</small>
            )}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <label style={{ fontSize:12, opacity:.8 }}>Por página:</label>
            <select value={pageSize} onChange={(e)=> { const ps = parseInt(e.target.value,10); setPageSize(ps); setPage(1); run(1, ps); }}>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <button onClick={()=> { const p = Math.max(1, page-1); setPage(p); run(p, pageSize); }} disabled={page<=1 || loading}>Anterior</button>
            <span style={{ minWidth:90, textAlign:'center' }}>Página {page} / {lastIndex}</span>
            <button onClick={()=> { const p = Math.min(lastIndex, page+1); setPage(p); run(p, pageSize); }} disabled={page>=lastIndex || loading}>Próxima</button>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function mapStatus(code){
  const c = Number(code||0);
  switch(c){
    case 11: return 'processed';
    case 12: return 'delivered';
    case 13: return 'click';
    case 14: return 'open';
    case 21: return 'bounce';
    case 22: return 'deferred';
    case 23: return 'dropped';
    case 24: return 'enabled';
    case 25: return 'group_resubscribe';
    case 26: return 'group_unsubscribe';
    case 27: return 'spam_report';
    case 28: return 'unsubscribe';
    case 0: default: return 'standby';
  }
}
