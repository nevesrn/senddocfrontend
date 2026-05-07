import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";
import { AuthContext } from "../contexts/AuthContext";

export default function LoginPage() {
  const { login: setAuthToken } = useContext(AuthContext);
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Preenche usuário salvo (lembre-me)
  useEffect(() => {
    const u = localStorage.getItem("remember_user");
    if (u) {
      setUser(u);
      setRemember(true);
    }
  }, []);

  function validate() {
    if (!user?.trim() || !password?.trim()) {
      setErr("Informe usuário e senha.");
      return false;
    }
    // se for e-mail, valida formato (opcional)
    if (user.includes("@")) {
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user);
      if (!ok) {
        setErr("E-mail inválido.");
        return false;
      }
    }
    return true;
  }

  async function submit(e) {
    e?.preventDefault?.();
    if (loading) return;
    setErr("");

    if (!validate()) return;

    setLoading(true);
    try {
      // URL relativa: funciona em dev (via proxy) e em produção (mesma origem)
      const res = await fetch(`/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ user, password }),
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        setErr(res.status === 401 ? "Usuário ou senha inválidos." : `Falha no login (HTTP ${res.status}). ${txt}`);
        return;
      }

      const data = await res.json();
      if (!data?.token) {
        setErr("Token não recebido da API.");
        return;
      }

      // lembra usuário se marcado
      if (remember) localStorage.setItem("remember_user", user.trim());
      else localStorage.removeItem("remember_user");

      // atualiza contexto (para ProtectedRoute reagir imediatamente)
      try { setAuthToken?.(data.token); } catch {}
      // redundância para compatibilidade com outras partes
      localStorage.setItem("token", data.token);
      navigate("/dashboard");
    } catch (ex) {
      console.error(ex);
      setErr("Erro de rede ao autenticar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        {/* Cabeçalho / Logo */}
        <div className="login-brand">
          {/* coloque seu logo em /public/logo.svg ou troque por <img src="/logo.png" .../> */}
          <div className="logo-circle">G</div>
          <div className="brand-text">
            <h1>Global Printer</h1>
            <p className="subtitle">Acesse seu painel</p>
          </div>
        </div>

        {/* Campos */}
        <label className="field">
          <span>Usuário ou e-mail</span>
          <input
            type="text"
            placeholder="seuemail@empresa.com"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            required
            autoComplete="username"
          />
        </label>

        <label className="field">
          <span>Senha</span>
          <div className="password-wrap">
            <input
              type={showPwd ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={10}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPwd ? "🙈" : "👁️"}
            </button>
          </div>
        </label>

        <div className="row-between">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Lembrar usuário</span>
          </label>

          <a className="forgot-link" href="/forgot" onClick={(e) => { e.preventDefault(); navigate('/forgot'); }}>
            Esqueci minha senha
          </a>
        </div>

        {err && <div className="alert error" role="alert">{err}</div>}

        <button type="submit" className="primary-btn" disabled={loading} aria-busy={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </button>

        {/* Rodapé */}
        <div className="footer-note">© {new Date().getFullYear()} SendDoc</div>
      </form>
    </div>
  );
}
