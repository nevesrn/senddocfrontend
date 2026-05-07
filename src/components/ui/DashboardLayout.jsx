import React, { useEffect, useState } from 'react';
import { Chart as ChartJS, LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';
import './components/ui/EmailDashboard.css';

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Tooltip, Legend);

export default function EmailDashboard() {
  const [resumo30Dias, setResumo30Dias] = useState({ labels: [], datasets: [] });
  const [resumo7Dias, setResumo7Dias] = useState({ labels: [], datasets: [] });

  useEffect(() => {
    async function fetchGraficos() {
      try {
        const res30 = await fetch('/api/emails/resumo30dias');
        const data30 = await res30.json();

        const res7 = await fetch('/api/emails/resumo7dias');
        const data7 = await res7.json();

        setResumo30Dias({
          labels: data30.map(r => r.dia_mes),
          datasets: [
            {
              label: 'Entregues',
              data: data30.map(r => r.entregues),
              borderColor: '#3498db',
              backgroundColor: 'rgba(52, 152, 219, 0.2)',
              tension: 0.3,
              fill: true
            },
            {
              label: 'Cliques + Abertos',
              data: data30.map(r => r.cliques + r.abertos),
              borderColor: '#2ecc71',
              backgroundColor: 'rgba(46, 204, 113, 0.2)',
              tension: 0.3,
              fill: true
            },
            {
              label: 'Falhas',
              data: data30.map(r => r.falhas),
              borderColor: '#e74c3c',
              backgroundColor: 'rgba(231, 76, 60, 0.2)',
              tension: 0.3,
              fill: true
            }
          ]
        });

        setResumo7Dias({
          labels: data7.map(r => r.dia_mes),
          datasets: [
            {
              label: 'Entregues',
              data: data7.map(r => r.entregues),
              borderColor: '#3498db',
              backgroundColor: 'rgba(52, 152, 219, 0.2)',
              tension: 0.3,
              fill: true
            },
            {
              label: 'Cliques + Abertos',
              data: data7.map(r => r.cliques + r.abertos),
              borderColor: '#2ecc71',
              backgroundColor: 'rgba(46, 204, 113, 0.2)',
              tension: 0.3,
              fill: true
            },
            {
              label: 'Falhas',
              data: data7.map(r => r.falhas),
              borderColor: '#e74c3c',
              backgroundColor: 'rgba(231, 76, 60, 0.2)',
              tension: 0.3,
              fill: true
            }
          ]
        });
      } catch (error) {
        console.error('Erro ao carregar gráficos:', error);
      }
    }

    fetchGraficos();
  }, []);

  return (
    <div className="dashboard">
      <div className="main-content">
        <div className="charts">
          <div className="chart-container">
            <h2>Resumo Semanal (Últimos 30 dias)</h2>
            <Line data={resumo30Dias} />
          </div>
          <div className="chart-container">
            <h2>Resumo Diário (Últimos 7 dias)</h2>
            <Line data={resumo7Dias} />
          </div>
        </div>
      </div>
    </div>
  );
}