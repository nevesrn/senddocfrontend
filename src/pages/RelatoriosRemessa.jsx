import React,{useEffect,useState} from "react";
import { API_BASE, apiFetch } from "../lib/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";

export default function RelatoriosRemessa(){
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [q, setQ] = useState("");
  const [from, setFrom] = useState(()=>new Date(new Date().setDate(new Date().getDate()-6)).toISOString().slice(0,10));
  const [to, setTo]     = useState(()=>new Date().toISOString().slice(0,10));
  const [page, setPage] = useState(1);
  const [pageSize,setPageSize] = useState(10);
  const [rows,setRows] = useState([]);
  const [total,setTotal] = useState(0);
  const [loading,setLoading] = useState(false);

  // Detalhes
  const [detailFile, setDetailFile] = useState("");
  const [detailRows, setDetailRows] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailErr, setDetailErr] = useState("");
  const [detailSummary, setDetailSummary] = useState(null); // métricas do arquivo selecionado

  async function run(p=page, ps=pageSize){
    const term = q.trim();
    if (!term) { setRows([]); setTotal(0); return; }
    setLoading(true);
    try{
      const toDate = new Date();
      const fromDate = new Date();
      fromDate.setDate(toDate.getDate() - 365);
      const pad = (n)=>String(n).padStart(2,'0');
      const fmt = (d)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
      const qs = new URLSearchParams({ page:String(p), pageSize:String(ps), q: term, from: fmt(fromDate), to: fmt(toDate) });
      const data = await apiFetch(`/api/relatorios/remessa?`+qs.toString());
      setRows(data.items||[]);
      setTotal(data.total||0);
    } finally{ setLoading(false); }
  }
  // não busca automaticamente sem termo; o usuário clica em Buscar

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
  async function loadDetails(arquivoNome, arquivoId){
    if (!arquivoId) { setDetailErr("Selecione um arquivo para ver os detalhes."); setDetailRows([]); return; }
    setDetailLoading(true); setDetailErr(""); setDetailRows([]);
    try{
      // Preferir endpoint por ID e retornar imediatamente
      try {
        const qsId = new URLSearchParams({ arquivoId: String(arquivoId), page: '1', pageSize: '500' });
        const resId = await apiFetch(`/api/relatorios/remessa/itens?` + qsId.toString());
        const itemsId = Array.isArray(resId) ? resId : (resId?.items || []);
        if (itemsId.length) { setDetailRows(itemsId); return; }
      } catch {}
      // Usa o número da remessa (maior sequência de dígitos) como termo de busca
      const digitChunks = String(arquivoNome).match(/\d+/g) || [];
      const mainDigits = digitChunks.sort((a,b)=>b.length-a.length)[0] || arquivoNome;
      const candidates = [arquivoNome];

      let data = [];
      let lastErr = "";
      for (const term of candidates){
        const urls = [
          // candidatos dedicados por arquivo/remessa (se o backend expuser)
          ...(arquivoId ? [
            // removido: endpoints genéricos não aceitam arquivoId
            // `/api/relatorios?arquivoId=${encodeURIComponent(arquivoId)}`,
            // `/api/emails/busca?arquivoId=${encodeURIComponent(arquivoId)}`,
            `/api/relatorios/remessa/detalhes?arquivoId=${encodeURIComponent(arquivoId)}`,
            `/api/relatorios/remessa/itens?arquivoId=${encodeURIComponent(arquivoId)}`,
          ] : []),
          // fallbacks genéricos de busca
        ];
        for (const u of urls){
          try {
            const res = await apiFetch(u);
            data = Array.isArray(res) ? res : (res?.items || []);
            if (data.length) break;
          } catch(e){ lastErr = String(e?.message||""); }
        }
        if (data.length) break;
      }

      // Filtra por nome exato (case-insensitive) ou por includes/dígitos; tenta também NomeArquivo
      const eq = (a,b) => String(a||"").toLowerCase() === String(b||"").toLowerCase();
      const inc = (a,b) => String(a||"").toLowerCase().includes(String(b||"").toLowerCase());
      let filtered = data.filter(r => eq(r.Arquivo_Nome, arquivoNome) || eq(r.NomeArquivo, arquivoNome));
      if (!filtered.length && mainDigits && mainDigits.length >= 4) {
        filtered = data.filter(r => inc(r.Arquivo_Nome, mainDigits) || inc(r.NomeArquivo, mainDigits));
      }
      setDetailRows(filtered);
    }catch(e){
      console.error(e);
      setDetailErr(String(e?.message||"Falha ao carregar detalhes"));
    }finally{ setDetailLoading(false); }
  }

  useEffect(()=>{
    const f = sp.get("file") || "";
    const fid = sp.get("fileId") || "";
    if (f && f !== detailFile){
      setDetailFile(f);
      // tenta resolver resumo a partir da lista já carregada
      const hit = rows.find(x => String(x.Arquivo_Nome||"").toLowerCase() === String(f).toLowerCase());
      if (hit) setDetailSummary({
        arquivo: hit.Arquivo_Nome,
        ultimoVenc: hit.UltimoVenc,
        qtd: hit.Arquivo_Quant,
        enviados: hit.Enviados,
        entregues: hit.Entregues,
        abertos: hit.Abertos,
        cliques: hit.Cliques,
        falhas: hit.Falhas,
      });
      loadDetails(f, fid || hit?.Arquivo_Id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  // Quando a lista de arquivos muda e já há um detailFile, tenta popular o summary
  useEffect(()=>{
    if (!detailFile || !rows?.length) return;
    const hit = rows.find(x => String(x.Arquivo_Nome||"").toLowerCase() === String(detailFile).toLowerCase());
    if (hit) setDetailSummary({
      arquivo: hit.Arquivo_Nome,
      ultimoVenc: hit.UltimoVenc,
      qtd: hit.Arquivo_Quant,
      enviados: hit.Enviados,
      entregues: hit.Entregues,
      abertos: hit.Abertos,
      cliques: hit.Cliques,
      falhas: hit.Falhas,
    });
  }, [rows, detailFile]);

  // Se veio com fileId (via dashboard), após carregar os detalhes calculamos o resumo e preenchemos a lista superior
  useEffect(()=>{
    const fidStr = sp.get('fileId') || '';
    if (!fidStr) return;
    if (!detailRows.length) return;
    let enviados=0, entregues=0, abertos=0, cliques=0, falhas=0;
    let arquivoNome = detailFile, arquivoQuant = null, ultimoVenc = null;
    for (const r of detailRows){
      enviados += 1;
      const st = Number(r.StatusEnvio ?? 0);
      if (st === 12) entregues += 1;
      if (st === 14) abertos += 1;
      if (st === 13) cliques += 1;
      if (st >= 21 && st <= 29) falhas += 1;
      if (!arquivoNome) arquivoNome = r.Arquivo_Nome;
      if (r.Arquivo_Quant != null) arquivoQuant = r.Arquivo_Quant;
      if (r.dtVencimento) {
        const dv = new Date(r.dtVencimento);
        if (!ultimoVenc || dv > ultimoVenc) ultimoVenc = dv;
      }
    }
    const summaryRow = {
      Arquivo_Id: parseInt(fidStr,10),
      Arquivo_Nome: arquivoNome,
      Arquivo_Quant: arquivoQuant,
      UltimoVenc: ultimoVenc ? ultimoVenc.toISOString() : null,
      Enviados: enviados,
      Entregues: entregues,
      Abertos: abertos,
      Cliques: cliques,
      Falhas: falhas,
    };
    setRows([summaryRow]);
    setTotal(1);
    setDetailSummary({
      arquivo: arquivoNome,
      ultimoVenc: summaryRow.UltimoVenc,
      qtd: arquivoQuant,
      enviados, entregues, abertos, cliques, falhas,
    });
  }, [detailRows]);

  // Ajusta período se vier na URL (?from=YYYY-MM-DD&to=YYYY-MM-DD)
  useEffect(()=>{
    const sf = sp.get('from');
    const st = sp.get('to');
    if (sf) setFrom(sf);
    if (st) setTo(st);
  }, [sp]);

  function exportCsv(){
    // Backend de export requer from/to. Usamos a mesma janela ampla da busca (365 dias)
    const toDate = new Date();
    const fromDate = new Date();
    fromDate.setDate(toDate.getDate() - 365);
    const pad = (n)=>String(n).padStart(2,'0');
    const fmt = (d)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const qs = new URLSearchParams({ from: fmt(fromDate), to: fmt(toDate) });
    const term = q.trim();
    if (term) qs.set("q", term);
    window.open(`${API_BASE}/api/relatorios/remessa/export?`+qs.toString(), "_blank");
  }

  const [exportingDetails, setExportingDetails] = useState(false);
  async function exportDetailsCsv(){
    // usa backend para exportar 100% dos itens por arquivoId (ignora paginação do grid)
    const fid = (sp.get('fileId') && parseInt(sp.get('fileId'),10)) ||
                rows.find?.(x => String(x.Arquivo_Nome||'').toLowerCase() === String(detailFile||'').toLowerCase())?.Arquivo_Id;
    if (!fid) return;
    setExportingDetails(true);
    try {
      const qs = new URLSearchParams({ arquivoId: String(fid) });
      window.open(`${API_BASE}/api/relatorios/remessa/export-detalhes?` + qs.toString(), '_blank');
    } finally {
      setExportingDetails(false);
    }
  }

  function exportTopCsv() {
    if (!rows || rows.length === 0) return;
    const headers = [
      'Arquivo','UltimoVenc','QtdArquivo','Enviados','Entregues','Abertos','Cliques','Falhas'
    ];
    const lines = [headers.join(';')];
    const sanitize = (v) => (v ?? '').toString().replace(/[\r\n;]/g, ' ').trim();
    for (const r of rows) {
      const vals = [
        r.Arquivo_Nome,
        r.UltimoVenc ? new Date(r.UltimoVenc).toLocaleDateString('pt-BR') : '-',
        r.Arquivo_Quant,
        r.Enviados,
        r.Entregues,
        r.Abertos,
        r.Cliques,
        r.Falhas,
      ].map(sanitize);
      lines.push(vals.join(';'));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    const today = new Date();
    const ymd = `${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}${String(today.getDate()).padStart(2,'0')}`;
    a.href = URL.createObjectURL(blob);
    a.download = `remessas_${ymd}.csv`;
    a.click();
    setTimeout(()=> URL.revokeObjectURL(a.href), 2000);
  }

  const lastIndex = Math.max(1, Math.ceil((total || 0) / pageSize));

  return (
    <Shell showSearch={false}>
      <div className="page" style={{padding:20}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
          <h1>Relatórios por Remessa</h1>
          <button onClick={()=>nav("/dashboard",{replace:true})}>← Voltar ao Dashboard</button>
        </div>

        <div style={{display:'flex',gap:8,margin:'10px 0 16px'}}>
          <input placeholder="Nome completo do arquivo ou nº da remessa" value={q} onChange={e=>{ setQ(e.target.value); setPage(1); }} />
          <button onClick={()=>run(1,pageSize)} disabled={loading}>{loading?"Carregando...":"Buscar"}</button>
          <button onClick={exportCsv} disabled={!total}>Exportar CSV</button>
        </div>

        <div style={{overflowX:'auto'}}>
          <table className="files-table" style={{width:'100%'}}>
            <thead>
              <tr>
                <th>Arquivo</th><th>Últ. Vencimento</th><th>Qtd Arquivo</th>
                <th>Enviados</th><th>Entregues</th><th>Abertos</th><th>Cliques</th><th>Falhas</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r,i)=>(
                <tr key={i}>
                  <td>
                    <a href="#" onClick={(e)=>{
                      e.preventDefault();
                      setDetailFile(r.Arquivo_Nome);
                      // guarda resumo do arquivo selecionado (totais da linha)
                      setDetailSummary({
                        arquivo: r.Arquivo_Nome,
                        ultimoVenc: r.UltimoVenc,
                        qtd: r.Arquivo_Quant,
                        enviados: r.Enviados,
                        entregues: r.Entregues,
                        abertos: r.Abertos,
                        cliques: r.Cliques,
                        falhas: r.Falhas,
                      });
                      loadDetails(r.Arquivo_Nome, r.Arquivo_Id);
                      const qsId = r.Arquivo_Id ? `&fileId=${encodeURIComponent(r.Arquivo_Id)}` : '';
                      nav(`/relatorios/remessa?file=${encodeURIComponent(r.Arquivo_Nome)}${qsId}`);
                    }}>
                      {r.Arquivo_Nome}
                    </a>
                  </td>
                  <td>{r.UltimoVenc ? new Date(r.UltimoVenc).toLocaleDateString('pt-BR') : '-'}</td>
                  <td>{r.Arquivo_Quant}</td>
                  <td>{r.Enviados}</td>
                  <td>{r.Entregues}</td>
                  <td>{r.Abertos}</td>
                  <td>{r.Cliques}</td>
                  <td>{r.Falhas}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8} style={{textAlign:'center',opacity:.7}}>Sem dados</td></tr>}
            </tbody>
          </table>
        </div>

        {detailFile && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 8, gap: 8 }}>
              <h2 style={{ margin: 0 }}>Detalhes da Remessa: {detailFile}</h2>
              <div style={{ display:'flex', gap: 8 }}>
                <button className="btn" onClick={exportTopCsv} disabled={!rows.length}>Exportar Remessas (CSV)</button>
                <button className="btn btn-blue" onClick={exportDetailsCsv} disabled={!detailRows.length}>Exportar Detalhes (CSV)</button>
                <button className="btn" onClick={()=>{ setDetailFile(""); setDetailRows([]); nav('/relatorios/remessa', { replace: true }); }}>Fechar</button>
              </div>
            </div>
            {detailSummary && (
              <div style={{
                display:'grid', gridTemplateColumns:'repeat(5, 1fr)', gap: 12,
                background:'#fff', padding: 12, borderRadius:8, boxShadow:'0 1px 6px rgba(0,0,0,.06)', marginBottom: 8
              }}>
                <div><strong>Qtd no Arquivo:</strong><div>{detailSummary.qtd ?? '-'}</div></div>
                <div><strong>Enviados:</strong><div>{detailSummary.enviados ?? '-'}</div></div>
                <div><strong>Entregues:</strong><div>{detailSummary.entregues ?? '-'}</div></div>
                <div><strong>Abertos:</strong><div>{detailSummary.abertos ?? '-'}</div></div>
                <div><strong>Cliques:</strong><div>{detailSummary.cliques ?? '-'}</div></div>
              </div>
            )}
            {detailErr && <div style={{ color:'#c0392b', marginBottom:8 }}><strong>Erro:</strong> {detailErr}</div>}
            <div style={{ overflowX:'auto' }}>
              <table className="files-table details-table" style={{ width:'100%' }}>
                <thead>
                  <tr>
                    <th>Obrigação/Notificação</th><th>Envio</th><th>Vencimento</th><th>Status</th>
                    <th>Código</th><th>Nome</th><th>E-mail</th><th>Arquivo</th><th>Qtd.Arquivo</th><th>Empresa</th>
                  </tr>
                </thead>
                <tbody>
                  {detailLoading ? (
                    <tr><td colSpan={10} style={{ textAlign:'center' }}>Carregando...</td></tr>
                  ) : detailRows.length ? detailRows.map((r, i) => {
                    const status = (r.StatusNome?.trim?.() || r.Expr1?.trim?.() || mapStatus(r.StatusEnvio));
                    return (
                      <tr key={i}>
                        <td>{r.X_Id_Message}</td>
                        <td>{r.dtEnvio ? new Date(r.dtEnvio).toLocaleString('pt-BR') : '-'}</td>
                        <td>{r.dtVencimento ? new Date(r.dtVencimento).toLocaleDateString('pt-BR') : '-'}</td>
                        <td>{status}</td>
                        <td>{r.codigo}</td>
                        <td>{r.nome}</td>
                        <td>{r.email}</td>
                        <td>{r.Arquivo_Nome}</td>
                        <td>{r.Arquivo_Quant}</td>
                        <td>{r.Cliente_NickName}</td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={10} style={{ textAlign:'center', opacity:.7 }}>Sem dados para exibir.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:12,gap:12}}>
          <div>
            {total > 0 && (
              <small>
                Mostrando {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} de {total}
              </small>
            )}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <label style={{ fontSize:12, opacity:.8 }}>Por página:</label>
            <select value={pageSize} onChange={(e)=>{ const ps = parseInt(e.target.value,10); setPageSize(ps); setPage(1); run(1,ps); }}>
              <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
            </select>
            <button onClick={()=>{ const p = Math.max(1, page-1); setPage(p); run(p,pageSize); }} disabled={page<=1 || loading}>◀ Anterior</button>
            <span style={{ minWidth:90, textAlign:'center' }}>Página {page} / {lastIndex}</span>
            <button onClick={()=>{ const p = Math.min(lastIndex, page+1); setPage(p); run(p,pageSize); }} disabled={page>=lastIndex || loading}>Próxima ▶</button>
          </div>
        </div>
      </div>
    </Shell>
  );
}




