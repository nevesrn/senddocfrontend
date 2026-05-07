// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";

import EmailDashboardApp from "./EmailDashboardApp";
import LoginPage from "./pages/Login";
import ProtectedRoute from "./routes/ProtectedRoute";
import CookieConsentBanner from "./components/CookieConsentBanner";

// Páginas
import Relatorios from "./pages/Relatorios";
import RelatoriosRemessa from "./pages/RelatoriosRemessa";
import Graficos from "./pages/Graficos";
import RelatoriosInsucesso from "./pages/RelatoriosInsucesso";
import EsqueciSenha from "./pages/EsqueciSenha";
import ComunicadosEspeciais from "./pages/ComunicadosEspeciais";

import "./index.css";

const isLogged = () => !!localStorage.getItem("token");

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
      <Routes>
        {/* Login */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot" element={<EsqueciSenha />} />

        {/* Redireciona raiz -> /dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <EmailDashboardApp />
            </ProtectedRoute>
          }
        />

        {/* Busca/Relatórios (página antiga de busca) */}
        <Route
          path="/relatorios"
          element={
            <ProtectedRoute>
              <Relatorios />
            </ProtectedRoute>
          }
        />

        {/* NOVAS ROTAS de relatórios */}
        {/* Removidos: /relatorios/operadora e /relatorios/vencimento */}
        <Route
          path="/relatorios/remessa"
          element={
            <ProtectedRoute>
              <RelatoriosRemessa />
            </ProtectedRoute>
          }
        />

        {/* Gráficos */}
        <Route
          path="/graficos"
          element={
            <ProtectedRoute>
              <Graficos />
            </ProtectedRoute>
          }
        />

        <Route
          path="/comunicados-especiais"
          element={
            <ProtectedRoute>
              <ComunicadosEspeciais />
            </ProtectedRoute>
          }
        />

        <Route
          path="/relatorios/insucesso"
          element={
            <ProtectedRoute>
              <RelatoriosInsucesso />
            </ProtectedRoute>
          }
        />

        {/* Curinga */}
        <Route
          path="*"
          element={<Navigate to={isLogged() ? "/dashboard" : "/login"} replace />}
        />
      </Routes>
      <CookieConsentBanner />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);
