// src/EmailDashboardApp.jsx
import React, { useState, useEffect, useContext } from 'react';
import { Line, Pie } from 'react-chartjs-2';
import { apiFetch, getRangeDays, API_BASE, apiDownload } from "./lib/api";
import { useDebounce } from "./lib/useDebounce";
import Shell from "./components/Shell";
import { AuthContext } from "./contexts/AuthContext";
import { useNavigate } from 'react-router-dom';

import {
  Chart as ChartJS,
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
ChartJS.register(ArcElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

import './components/ui/EmailDashboard.css';

export default function EmailDashboardApp() {
  const nav = useNavigate();
  const { user } = useContext(AuthContext);
  const [days, setDays] = useState(7);
  const [empresaId, setEmpresaId] = useState(null);

  const [loadingChart, setLoadingChart] = useState(false);
  const [chartData, setChartData] = useState(null);
  const [emailStats, setEmailStats] = useState({ enviados: 0, entrega: '0%', abertura: '0%', cliques: '0%' });
  const [summary30, setSummary30] = useState({ total:0, entregues:0, abertos:0, cliques:0, falhas:0 });
  const [summary30ByEmpresa, setSummary30ByEmpresa] = useState([]); // [{empresaId, total, entregues, abertos, cliques, falhas}]
  const [clienteMap, setClienteMap] = useState({}); // { [id]: nome }

  const [arquivosData, setArquivosData] = useState({ items: [], total: 0, page: 1, pageSize: 10, __all__: null });
  const [fileQuery, setFileQuery] = useState("");
  const debouncedFileQuery = useDebounce(fileQuery, 400);

  // cards + gráfico
  useEffect(() => {
    (async () => {
      try {
        setLoadingChart(true);
        const { from, to } = getRangeDays(days);
        const qp = new URLSearchParams({ from, to });
        if (empresaId != null) qp.set("empresaId", String(empresaId));
        const rows = await apiFetch(`/api/monitor/empresa-produto?${qp.toString()}`);

        let total = 0, entregues = 0, abertos = 0, cliques = 0, falhas = 0;
        for (const r of rows || []) {
          total     += Number(r.Total     || 0);
          entregues += Number(r.Entregues || 0);
          abertos   += Number(r.Abertos   || 0);
          cliques   += Number(r.Cliques   || 0);
          falhas    += Number(r.Falhas    || 0);
        }
        const positivos = entregues + abertos + cliques;
        setEmailStats({
          enviados: total,
          entrega: total ? `${((positivos/total)*100).toFixed(1)}%` : '0%',
          abertura: total ? `${((abertos/total)*100).toFixed(1)}%` : '0%',
          cliques:  total ? `${((cliques/total)*100).toFixed(1)}%` : '0%',
        });

        const byDay = new Map();
        for (const r of rows || []) {
          const dia = r.Dia?.slice?.(0,10) || r.Dia;
          if (!byDay.has(dia)) byDay.set(dia, { Entregues:0, Abertos:0, Cliques:0, Falhas:0 });
          const acc = byDay.get(dia);
          acc.Entregues += Number(r.Entregues || 0);
          acc.Abertos   += Number(r.Abertos   || 0);
          acc.Cliques   += Number(r.Cliques   || 0);
          acc.Falhas    += Number(r.Falhas    || 0);
        }
        const labels = Array.from(byDay.keys()).sort();
        const entreguesArr = labels.map(d => byDay.get(d).Entregues);
        const abertosArr   = labels.map(d => byDay.get(d).Abertos);
        const cliquesArr   = labels.map(d => byDay.get(d).Cliques);
        const falhasArr    = labels.map(d => byDay.get(d).Falhas);

        setChartData({
          labels,
          datasets: [
            { label: 'Entregues', data: entreguesArr, borderColor: 'blue', backgroundColor: 'rgba(52, 152, 219, 0.2)', tension: 0.3, fill: true },
            { label: 'Abertos + Cliques', data: abertosArr.map((a,i)=>a+cliquesArr[i]), borderColor: 'green', backgroundColor: 'rgba(46, 204, 113, 0.2)', tension: 0.3, fill: true },
            { label: 'Falhas', data: falhasArr, borderColor: 'red', backgroundColor: 'rgba(231, 76, 60, 0.2)', tension: 0.3, fill: true },
          ],
        });
      } catch (err) {
        console.error("Erro agregados empresa-produto:", err);
        setChartData(null);
        setEmailStats({ enviados: 0, entrega: '0%', abertura: '0%', cliques: '0%' });
      } finally {
        setLoadingChart(false);
      }
    })();
  }, [days, empresaId]);

  // resumo 30 dias (por operadora e geral) calculado a partir de /api/monitor/empresa-produto
  useEffect(() => {
    (async () => {
      try {
        const { from, to } = getRangeDays(30);
        const qp = new URLSearchParams({ from, to });
        if (empresaId != null) qp.set('empresaId', String(empresaId));
        const rows = await apiFetch(`/api/monitor/empresa-produto?${qp.toString()}`);

        // Agrupar por Empresa_Id
        const byEmp = new Map();
        for (const r of rows || []) {
          const emp = r.Empresa_Id ?? r.empresaId ?? 'N/A';
          if (!byEmp.has(emp)) byEmp.set(emp, { empresaId: emp, total:0, entregues:0, abertos:0, cliques:0, falhas:0 });
          const acc = byEmp.get(emp);
          acc.total     += Number(r.Total     || 0);
          acc.entregues += Number(r.Entregues || 0);
          acc.abertos   += Number(r.Abertos   || 0);
          acc.cliques   += Number(r.Cliques   || 0);
          acc.falhas    += Number(r.Falhas    || 0);
        }
        const list = Array.from(byEmp.values()).sort((a,b)=> String(a.empresaId).localeCompare(String(b.empresaId)));
        setSummary30ByEmpresa(list);

        // Totais gerais (soma de todas as operadoras listadas)
        const total = list.reduce((s,x)=>s+x.total,0);
        const entregues = list.reduce((s,x)=>s+x.entregues,0);
        const abertos = list.reduce((s,x)=>s+x.abertos,0);
        const cliques = list.reduce((s,x)=>s+x.cliques,0);
        const falhas = list.reduce((s,x)=>s+x.falhas,0);
        setSummary30({ total, entregues, abertos, cliques, falhas });
      } catch (e) {
        console.error('Erro resumo-30:', e);
        setSummary30({ total:0, entregues:0, abertos:0, cliques:0, falhas:0 });
        setSummary30ByEmpresa([]);
      }
    })();
  }, [empresaId]);

  // Carrega dicionário de clientes (id -> nome) para nome da operadora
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
      } catch (e) {
        console.warn('Falha ao carregar clientes:', e?.message || e);
      }
    })();
  }, []);

  // Ajusta título da seção de arquivos (evita problemas de encoding do arquivo original)
  useEffect(() => {
    try {
      document.querySelectorAll('.files-header h2').forEach(h => {
        const t = (h.textContent || '').toLowerCase();
        if (t.includes('arquivos') || t.includes('janela') || t.includes('�')) {
          h.textContent = 'Últimos Arquivos Processados';
        }
      });
    } catch {}
  }, []);

  // Se usuário for operadora, fixa o empresaId do filtro
  useEffect(() => {
    if (user?.role && String(user.role).toLowerCase() !== 'admin') {
      if (user?.empresaId != null) setEmpresaId(user.empresaId);
    } else {
      // admin visualiza tudo
      setEmpresaId(null);
    }
  }, [user]);

  // remessas
  useEffect(() => {
    (async () => {
      try {
        const { from, to } = getRangeDays(days);
        const q = debouncedFileQuery.trim();
        const params = new URLSearchParams({ from, to, ...(q ? { q } : {}), page: String(arquivosData.page), pageSize: String(arquivosData.pageSize) });

        let data;
        try { data = await apiFetch(`/api/monitor/arquivos?${params.toString()}`); }
        catch { data = await apiFetch(`/api/monitor/arquivos?from=${from}&to=${to}`); }

        if (Array.isArray(data)) {
          let all = data;
          if (q) {
            const qDigits = q.replace(/\D+/g, "");
            all = all.filter(item => {
              const nome = String(item.Arquivo_Nome || "").toUpperCase();
              const hitNome = nome.includes(q.toUpperCase());
              const hitRemessa = qDigits ? (nome.match(/\d+/g) || []).some(chunk => chunk.includes(qDigits)) : false;
              return hitNome || hitRemessa;
            });
          }
          const total = all.length;
          const start = (arquivosData.page - 1) * arquivosData.pageSize;
          const end   = start + arquivosData.pageSize;
          const pageItems = all.slice(start, end);

          setArquivosData(a => ({ ...a, items: pageItems, total, __all__: all }));
        } else {
          setArquivosData(a => ({
            ...a,
            items: data.items || [],
            total: Number(data.total || 0),
            page: Number(data.page || a.page),
            pageSize: Number(data.pageSize || a.pageSize),
            __all__: null
          }));
        }
      } catch (err) {
        console.error("Erro ao buscar remessas:", err);
        setArquivosData(a => ({ ...a, items: [], total: 0, __all__: null }));
      }
    })();
  }, [days, debouncedFileQuery, arquivosData.page, arquivosData.pageSize]);

  function onPageChange(next) { setArquivosData(a => ({ ...a, page: next })); }

  return (
    <Shell
      showSearch
      onSearchEnter={(q)=>window.location.assign(`/relatorios?q=${encodeURIComponent(q)}`)}
    >
      {/* cards */}
      <div className="cards-container">
        <div className="card blue"><h3>{emailStats.enviados.toLocaleString()}</h3><p>E-mails Enviados</p></div>
        <div className="card green"><h3>{emailStats.entrega}</h3><p>Taxa de Entrega</p></div>
        <div className="card green"><h3>{emailStats.abertura}</h3><p>Taxa de Abertura</p></div>
        <div className="card green"><h3>{emailStats.cliques}</h3><p>Taxa de Cliques</p></div>
      </div>

      {/* filtros 7/30 */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        <button onClick={() => setDays(7)} className={`filter-btn ${days === 7 ? 'active' : ''}`}>7 dias</button>
        <button onClick={() => setDays(30)} className={`filter-btn ${days === 30 ? 'active' : ''}`}>30 dias</button>
      </div>

      {/* charts */}
      <div className="charts" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr',  gap: '20px', alignItems: 'stretch' }}>
        <div className="chart-container" style={{ backgroundColor: '#fff', borderRadius: 8, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,.05)', height: 400 }}>
          <h2>Resumo de Envio de E-mails</h2>
          {loadingChart ? <p>Carregando gráfico...</p> : chartData ? (
            <Line data={chartData} options={{
              responsive: true,
              plugins: { legend: { position: 'top' }, tooltip: { mode: 'index', intersect: false } },
              interaction: { mode: 'nearest', axis: 'x', intersect: false },
              scales: { x: { title: { display: true, text: 'Período' }, ticks: { maxRotation: 45, minRotation: 45 } },
                        y: { title: { display: true, text: 'Quantidade' }, beginAtZero: true }, },
            }}/>
          ) : <p>Nenhum dado para exibir.</p>}
        </div>

        <div className="chart-container" style={{ backgroundColor: '#fff', borderRadius: 8, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,.05)', height: 400, display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center' }}>
          <h2 style={{ textAlign: 'center', marginBottom: '10px' }}>Status de Entrega</h2>
          {chartData && (
            <Pie
              data={{
                labels: ['Entregues', 'Abertos + Cliques', 'Falhas'],
                datasets: [{
                  data: [
                    chartData.datasets[0].data.reduce((a, v) => a + v, 0),
                    chartData.datasets[1].data.reduce((a, v) => a + v, 0),
                    chartData.datasets[2].data.reduce((a, v) => a + v, 0),
                  ],
                  backgroundColor: ['#3498db', '#2ecc71', '#e74c3c'],
                  hoverOffset: 6,
                }],
              }}
              options={{ plugins: { legend: { position: 'bottom' } }, maintainAspectRatio: false }}
              height={280}
              width={280}
            />
          )}
        </div>
      </div>

      {/* remessas */}
      <div style={{ height: 12 }} />
      {/* Resumo 30 dias (tabela) */}
      <div className="files-section">
        <div className="files-header">
          <div className="files-bar" />
          <h2>Resumo de Envio por Operadora</h2>
        </div>
        <div style={{ margin: '10px 0 16px' }} />
        <table className="files-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Operadora</th>
              <th>Enviados</th>
              <th>Entregues</th>
              <th>Abertos</th>
              <th>Cliques</th>
              <th>Insucessos</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {summary30ByEmpresa.map(row => (
              <tr key={row.empresaId}>
                <td>{clienteMap?.[row.empresaId] ?? row.empresaId}</td>
                <td>{row.total.toLocaleString()}</td>
                <td>{row.entregues.toLocaleString()}</td>
                <td>{row.abertos.toLocaleString()}</td>
                <td>{row.cliques.toLocaleString()}</td>
                <td style={{ color: '#c0392b' }}>{row.falhas.toLocaleString()}</td>
                <td>
                  <button
                    className="btn"
                    disabled={!row.falhas}
                    onClick={() => {
                      const { from, to } = getRangeDays(30);
                      const qs = new URLSearchParams({ from, to, empresaId: String(row.empresaId) });
                      nav(`/relatorios/insucesso?${qs.toString()}`);
                    }}
                  >Ver Insucessos</button>
                </td>
              </tr>
            ))}
            {!summary30ByEmpresa.length && (
              <tr>
                <td colSpan={7} style={{ textAlign:'center', opacity:.7 }}>Sem dados</td>
              </tr>
            )}
            {summary30ByEmpresa.length > 1 && (
              <tr>
                <td><strong>Total</strong></td>
                <td><strong>{summary30.total.toLocaleString()}</strong></td>
                <td><strong>{summary30.entregues.toLocaleString()}</strong></td>
                <td><strong>{summary30.abertos.toLocaleString()}</strong></td>
                <td><strong>{summary30.cliques.toLocaleString()}</strong></td>
                <td style={{ color:'#c0392b' }}><strong>{summary30.falhas.toLocaleString()}</strong></td>
                <td></td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="files-section">
        <div className="files-header">
          <div className="files-bar" />
          <h2>Últimos Arquivos (janela)</h2>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', margin: '10px 0 16px' }}>
          <input
            type="text"
            value={fileQuery}
            onChange={(e) => { const v = e.target.value; setFileQuery(v); setArquivosData(a => ({ ...a, page: 1 })); }}
            placeholder="Buscar por nome do arquivo ou remessa (ex.: 4582274)..."
            style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid #ddd' }}
          />
          <select
            value={arquivosData.pageSize}
            onChange={(e) => setArquivosData(a => ({ ...a, pageSize: parseInt(e.target.value,10), page: 1 }))}
            style={{ padding: 8, borderRadius: 6, border: '1px solid #ddd' }}
          >
            <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
          </select>
        </div>

        <table className="files-table">
          <thead>
            <tr>
              <th>Nome do Arquivo</th><th>Vencimento</th><th>Quant. no Arquivo</th>
              <th>Enviados (janela)</th><th>Entregues</th><th>Abertos</th><th>Cliques</th><th>Falhas</th>
            </tr>
          </thead>
          <tbody>
            {arquivosData.items.map((a, idx) => (
              <tr key={idx}>
                <td>
                  <a href="#" onClick={(e)=>{ e.preventDefault(); const nome = a.Arquivo_Nome || a.NomeArquivo; const fid = a.Arquivo_Id || a.Id || a.id; const qsId = fid ? `&fileId=${encodeURIComponent(fid)}` : ''; nav(`/relatorios/remessa?file=${encodeURIComponent(nome)}${qsId}`); }}>
                    {a.Arquivo_Nome || a.NomeArquivo}
                  </a>
                </td>
                <td>{(a.UltimoVenc || a.Vencimento) ? new Date(a.UltimoVenc || a.Vencimento).toLocaleDateString('pt-BR') : '-'}</td>
                <td>{a.Arquivo_Quant ?? a.Quantidade ?? '-'}</td>
                <td>{a.Enviados ?? '-'}</td>
                <td>{a.Entregues ?? '-'}</td>
                <td>{a.Abertos ?? '-'}</td>
                <td>{a.Cliques ?? '-'}</td>
                <td>{a.Falhas ?? '-'}</td>
              </tr>
            ))}
            {arquivosData.items.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign:'center', opacity:.7 }}>Nenhuma remessa na janela.</td></tr>
            )}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <div>
            {arquivosData.total > 0 && (
              <small>
                Mostrando {(arquivosData.page - 1) * arquivosData.pageSize + 1}
                {" - "}
                {Math.min(arquivosData.page * arquivosData.pageSize, arquivosData.total)}
                {" de "}
                {arquivosData.total}
              </small>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems:'center' }}>
            <button onClick={() => onPageChange(Math.max(1, arquivosData.page - 1))} disabled={arquivosData.page <= 1}>◀ Anterior</button>
            <span>Página {arquivosData.page}</span>
            <button
              onClick={() => {
                const last = Math.max(1, Math.ceil((arquivosData.total || 0) / arquivosData.pageSize));
                onPageChange(Math.min(last, arquivosData.page + 1));
              }}
              disabled={arquivosData.page >= Math.ceil((arquivosData.total || 0) / arquivosData.pageSize)}
            >Próxima ▶</button>
          </div>
        </div>
      </div>
    </Shell>
  );
}
