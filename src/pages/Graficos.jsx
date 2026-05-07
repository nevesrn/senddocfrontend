import React, { useEffect, useState, useContext } from "react";
import { apiFetch, getRangeDays } from "../lib/api";
import { Line, Pie } from "react-chartjs-2";
import { useNavigate } from "react-router-dom";
import Shell from "../components/Shell";
import { AuthContext } from "../contexts/AuthContext";

import {
  Chart as ChartJS, ArcElement, LineElement, PointElement,
  CategoryScale, LinearScale, Tooltip, Legend, Filler
} from "chart.js";
ChartJS.register(ArcElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

export default function Graficos() {
  const nav = useNavigate();
  const { user } = useContext(AuthContext);
  const [days, setDays] = useState(7);
  const [empresaId, setEmpresaId] = useState(""); // opcional
  // De-para de Operadoras para dropdown
  const OPERADORAS = [
    { id: "", label: "Todas as Operadoras" },
    { id: "2", label: "Hapvida" },
    { id: "30", label: "NDI-SP" },
    { id: "31", label: "CCG" },
    { id: "32", label: "CLINIPAM" },
    { id: "33", label: "NDI-MG" },
  ];
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState(null);
  const [totais, setTotais] = useState({ total: 0, entregues: 0, abertos: 0, cliques: 0, falhas: 0 });
  const [byProduto, setByProduto] = useState([]); // [{ produto, total, entregues, abertos, cliques, falhas }]

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { from, to } = getRangeDays(days);
        const qs = new URLSearchParams({ from, to });
        if (empresaId) qs.set("empresaId", empresaId);

        const rows = await apiFetch(`/api/monitor/empresa-produto?` + qs.toString());
        const byDay = new Map();
        let total = 0, entregues = 0, abertos = 0, cliques = 0, falhas = 0;
        for (const r of rows || []) {
          const dia = r.Dia?.slice?.(0,10) || r.Dia;
          if (!byDay.has(dia)) byDay.set(dia, { Entregues:0, Abertos:0, Cliques:0, Falhas:0 });
          const acc = byDay.get(dia);
          acc.Entregues += Number(r.Entregues || 0);
          acc.Abertos   += Number(r.Abertos   || 0);
          acc.Cliques   += Number(r.Cliques   || 0);
          acc.Falhas    += Number(r.Falhas    || 0);
          total     += Number(r.Total     || 0);
          entregues += Number(r.Entregues || 0);
          abertos   += Number(r.Abertos   || 0);
          cliques   += Number(r.Cliques   || 0);
          falhas    += Number(r.Falhas    || 0);
        }

        const labels = Array.from(byDay.keys()).sort();
        const entreguesArr = labels.map(d => byDay.get(d).Entregues);
        const abertosArr   = labels.map(d => byDay.get(d).Abertos);
        const cliquesArr   = labels.map(d => byDay.get(d).Cliques);
        const falhasArr    = labels.map(d => byDay.get(d).Falhas);

        setChartData({
          labels,
          datasets: [
            { label: "Entregues", data: entreguesArr, borderColor: "blue",  backgroundColor: "rgba(52,152,219,.2)", tension: .3, fill: true },
            { label: "Abertos + Cliques", data: abertosArr.map((a,i)=>a+cliquesArr[i]), borderColor: "green", backgroundColor: "rgba(46,204,113,.2)", tension: .3, fill: true },
            { label: "Falhas", data: falhasArr, borderColor: "red", backgroundColor: "rgba(231,76,60,.2)", tension: .3, fill: true },
          ],
        });
        setTotais({ total, entregues, abertos, cliques, falhas });

        // Resumo por produto (somatório no período)
        const bp = new Map();
        for (const r of rows || []) {
          const key = (r.Produto ?? 'N/A');
          if (!bp.has(key)) bp.set(key, { produto: key, total: 0, entregues: 0, abertos: 0, cliques: 0, falhas: 0 });
          const acc = bp.get(key);
          acc.total     += Number(r.Total     || 0);
          acc.entregues += Number(r.Entregues || 0);
          acc.abertos   += Number(r.Abertos   || 0);
          acc.cliques   += Number(r.Cliques   || 0);
          acc.falhas    += Number(r.Falhas    || 0);
        }
        const list = Array.from(bp.values()).sort((a,b)=> String(a.produto).localeCompare(String(b.produto)));
        setByProduto(list);
      } catch (e) {
        console.error(e);
        setChartData(null);
        setTotais({ total: 0, entregues: 0, abertos: 0, cliques: 0, falhas: 0 });
      } finally {
        setLoading(false);
      }
    })();
  }, [days, empresaId]);

  // Se for operadora, fixa o empresaId do usuário e oculta o seletor
  useEffect(() => {
    const isAdmin = user?.role && String(user.role).toLowerCase() === 'admin';
    if (!isAdmin && user?.empresaId != null) {
      setEmpresaId(String(user.empresaId));
    }
    if (isAdmin) {
      // admin pode alternar
      // mantém estado atual (incl. vazio para todas)
    }
  }, [user]);

  return (
    <Shell showSearch={false}>
      <div className="page" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h1>Gráficos</h1>
          <button onClick={() => nav("/dashboard", { replace: true })}>← Voltar ao Dashboard</button>
        </div>

        <div style={{ display:'flex', gap: 8, marginBottom: 12 }}>
          <button onClick={() => setDays(7)}  className={`filter-btn ${days===7 ? 'active' : ''}`}>7 dias</button>
          <button onClick={() => setDays(30)} className={`filter-btn ${days===30 ? 'active' : ''}`}>30 dias</button>
          {(!user?.role || String(user.role).toLowerCase() === 'admin') ? (
            <select
              value={empresaId}
              onChange={(e)=>setEmpresaId(e.target.value)}
              style={{ marginLeft: 8, padding: 8, borderRadius: 6, border: "1px solid #ddd" }}
            >
              {OPERADORAS.map(op => (
                <option key={op.id || 'all'} value={op.id}>{op.label}</option>
              ))}
            </select>
          ) : null}
        </div>

        {/* Cards de totais filtrados */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
          <div style={{ background:'#fff', borderRadius:8, padding:16, boxShadow:'0 1px 6px rgba(0,0,0,.06)' }}>
            <h3 style={{ margin:0 }}>{totais.total.toLocaleString()}</h3>
            <p style={{ margin:0, opacity:.7 }}>E-mails Enviados</p>
          </div>
          <div style={{ background:'#fff', borderRadius:8, padding:16, boxShadow:'0 1px 6px rgba(0,0,0,.06)' }}>
            <h3 style={{ margin:0 }}>{totais.entregues.toLocaleString()}</h3>
            <p style={{ margin:0, opacity:.7 }}>Entregues</p>
          </div>
          <div style={{ background:'#fff', borderRadius:8, padding:16, boxShadow:'0 1px 6px rgba(0,0,0,.06)' }}>
            <h3 style={{ margin:0 }}>{totais.abertos.toLocaleString()}</h3>
            <p style={{ margin:0, opacity:.7 }}>Abertos</p>
          </div>
          <div style={{ background:'#fff', borderRadius:8, padding:16, boxShadow:'0 1px 6px rgba(0,0,0,.06)' }}>
            <h3 style={{ margin:0 }}>{totais.cliques.toLocaleString()}</h3>
            <p style={{ margin:0, opacity:.7 }}>Cliques</p>
          </div>
        </div>

        <div className="charts" style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap: 20, alignItems:'stretch' }}>
          <div className="chart-container" style={{ background:'#fff', borderRadius:8, padding:20, boxShadow:'0 2px 8px rgba(0,0,0,.05)', height: 420 }}>
            <h3>Resumo por Período</h3>
            {loading ? <p>Carregando...</p> : chartData ? (
              <Line
                data={chartData}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'top' }, tooltip: { mode:'index', intersect:false }},
                  interaction: { mode:'nearest', axis:'x', intersect:false },
                  scales: { x: { ticks: { maxRotation: 45, minRotation: 45 }}, y: { beginAtZero: true } }
                }}
              />
            ) : <p>Nenhum dado.</p>}
          </div>

          <div className="chart-container" style={{ background:'#fff', borderRadius:8, padding:20, boxShadow:'0 2px 8px rgba(0,0,0,.05)', height: 420, display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center' }}>
            <h3 style={{ textAlign:'center', marginBottom:10 }}>Status (Soma do Período)</h3>
            {chartData && (
              <Pie
                data={{
                  labels: ["Entregues", "Abertos+Cliques", "Falhas"],
                  datasets: [{
                    data: [
                      chartData.datasets[0].data.reduce((a,v)=>a+v,0),
                      chartData.datasets[1].data.reduce((a,v)=>a+v,0),
                      chartData.datasets[2].data.reduce((a,v)=>a+v,0),
                    ],
                    backgroundColor: ["#3498db","#2ecc71","#e74c3c"],
                  }]
                }}
                options={{ plugins: { legend: { position: 'bottom' }}, maintainAspectRatio: false }}
                height={300}
                width={300}
              />
            )}
          </div>
        </div>

        {/* Resumo por Produto (abaixo dos gráficos) */}
        <div className="files-section" style={{ marginTop: 12 }}>
          <div className="files-header">
            <div className="files-bar" />
            <h2>Resumo de Envio por Produto - Últimos {days} dias</h2>
          </div>
          <div style={{ margin: '10px 0 16px' }} />
          <table className="files-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Enviados</th>
                <th>Entregues</th>
                <th>Abertos</th>
                <th>Cliques</th>
                <th>Insucessos</th>
              </tr>
            </thead>
            <tbody>
              {byProduto.map((p, i) => (
                <tr key={i}>
                  <td>{p.produto}</td>
                  <td>{p.total.toLocaleString()}</td>
                  <td>{p.entregues.toLocaleString()}</td>
                  <td>{p.abertos.toLocaleString()}</td>
                  <td>{p.cliques.toLocaleString()}</td>
                  <td style={{ color:'#c0392b' }}>{p.falhas.toLocaleString()}</td>
                </tr>
              ))}
              {!byProduto.length && (
                <tr><td colSpan={6} style={{ textAlign:'center', opacity:.7 }}>{loading? 'Carregando...' : 'Sem dados'}</td></tr>
              )}
              {byProduto.length > 1 && (
                <tr>
                  <td><strong>Total</strong></td>
                  <td><strong>{totais.total.toLocaleString()}</strong></td>
                  <td><strong>{totais.entregues.toLocaleString()}</strong></td>
                  <td><strong>{totais.abertos.toLocaleString()}</strong></td>
                  <td><strong>{totais.cliques.toLocaleString()}</strong></td>
                  <td style={{ color:'#c0392b' }}><strong>{totais.falhas.toLocaleString()}</strong></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Botão para gerar/baixar PDF via impressão do navegador */}
        <div style={{ marginTop: 12 }} className="no-print">
          <button onClick={() => window.print()} className="filter-btn">Baixar PDF desta visualização</button>
        </div>
      </div>
    </Shell>
  );
}
