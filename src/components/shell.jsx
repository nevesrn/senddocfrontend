// src/components/Shell.jsx
import React, { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

export default function Shell({ children, showSearch = true, onSearchEnter }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const { user, logout } = useContext(AuthContext);

  function onKeyDownSearch(e) {
    if (e.key === "Enter") {
      const q = (search || "").trim();
      if (!q) return;
      if (onSearchEnter) onSearchEnter(q);
      else navigate(`/relatorios?q=${encodeURIComponent(q)}`);
    }
  }

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-content">
          <div className="logo">EmailAnalytics</div>
          <ul className="nav-menu">
            <li className={`nav-item ${location.pathname.startsWith("/dashboard") ? "active" : ""}`}>
              <Link to="/dashboard"><i className="fas fa-tachometer-alt"></i> Monitoramento</Link>
            </li>

            <li className={`nav-item ${location.pathname.startsWith("/relatorios/remessa") ? "active" : ""}`}>
              <Link to="/relatorios/remessa"><i className="fas fa-envelope"></i> Relatórios</Link>
            </li>

            <li className={`nav-item ${location.pathname.startsWith("/graficos") ? "active" : ""}`}>
              <Link to="/graficos"><i className="fas fa-chart-line"></i> Gráficos</Link>
            </li>

            <li className={`nav-item ${location.pathname.startsWith("/comunicados-especiais") ? "active" : ""}`}>
              <Link to="/comunicados-especiais"><i className="fas fa-bullhorn"></i> Comunicados</Link>
            </li>

            {/* Removidos: Relat. por Operadora e Relat. por Vencimento */}

            <li className="nav-item"><i className="fas fa-file-alt"></i> Templates</li>
            <li className="nav-item"><i className="fas fa-users"></i> Contatos</li>
            <li className="nav-item"><i className="fas fa-cog"></i> Configurações</li>
          </ul>
        </div>
        <div className="sidebar-footer">
          <p>© 2025 SendDoc</p>
        </div>
      </div>

      {/* Main */}
      <div className="main-content">
        {/* Header */}
        <div className="header">
          {showSearch && (
            <div className="search-bar">
              <i className="fas fa-search"></i>
              <input
                type="text"
                placeholder="Pesquisar por Obrigacao, Notificacao, e-mail ou código..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={onSearchEnter ? onKeyDownSearch : onKeyDownSearch}
              />
            </div>
          )}
          <div className="date-filter" style={{ display:'flex', alignItems:'center', gap: 8 }}>
            {user && (
              <div title={user?.name || ''} style={{ fontSize: 13, opacity: .8 }}>
                {user?.name || 'usuario@dominio'}
              </div>
            )}
            <button onClick={() => { try { logout(); } finally { navigate('/login', { replace: true }); } }} className="ghost-btn" title="Sair">
              Sair
            </button>
          </div>
        </div>

        {/* Conteúdo específico da página */}
        {children}
      </div>
    </div>
  );
}
