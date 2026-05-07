// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";

import Login from "./pages/Login";
import EmailDashboardApp from "./EmailDashboardApp";

import Relatorios from "./pages/Relatorios"; // se ainda usa a genérica
import RelatoriosOperadora from "./pages/RelatoriosOperadora";
import RelatoriosVencimento from "./pages/RelatoriosVencimento";
import RelatoriosRemessa from "./pages/RelatoriosRemessa";
import Graficos from "./pages/Graficos";

// Guard simples por token
function Protected() {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />; // <- libera o espaço para as rotas filhas renderizarem
}

export default function App() {
  const [booted, setBooted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    setIsAuthenticated(!!localStorage.getItem("token"));
    setBooted(true);
  }, []);

  if (!booted) return null;

  return (
    <Router>
      <Routes>
        {/* pública */}
        <Route path="/login" element={<Login />} />

        {/* bloco protegido */}
        <Route element={<Protected />}>
          {/* dashboard */}
          <Route path="/dashboard" element={<EmailDashboardApp />} />

          {/* relatórios (cada um é uma página separada) */}
          <Route path="/relatorios/remessa" element={<RelatoriosRemessa />} />
          <Route path="/relatorios/operadora" element={<RelatoriosOperadora />} />
          <Route path="/relatorios/vencimento" element={<RelatoriosVencimento />} />
          {/* se ainda tiver a página genérica */}
          <Route path="/relatorios" element={<Relatorios />} />

          {/* gráficos */}
          <Route path="/graficos" element={<Graficos />} />
          
        </Route>

        {/* raiz → dashboard (se autenticado) ou login */}
        <Route
          path="/"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          }
        />

        {/* 404 simples (sem redirecionar pro dashboard para facilitar debug) */}
        <Route
          path="*"
          element={
            <div style={{ padding: 24 }}>
              <h2>Rota não encontrada</h2>
              <p>Confira o caminho digitado ou os <code>Link</code> do menu.</p>
            </div>
          }
        />
      </Routes>
    </Router>
  );
}
