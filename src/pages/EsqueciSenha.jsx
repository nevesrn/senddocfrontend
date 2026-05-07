// src/pages/EsqueciSenha.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../lib/api";
import "./Login.css";

export default function EsqueciSenha() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [step, setStep] = useState(1);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRequestCode(e) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/forgot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (!res.ok) {
        setMsg("Falha ao solicitar codigo. Tente novamente.");
        return;
      }

      setMsg("Se o e-mail existir na base, enviamos um codigo de verificacao.");
      setStep(2);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        setMsg(txt || "Codigo invalido.");
        return;
      }

      setMsg("Codigo validado. Agora informe a nova senha.");
      setStep(3);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), newPassword: newPwd }),
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        setMsg(txt || "Nao foi possivel redefinir a senha.");
        return;
      }

      setMsg("Senha atualizada com sucesso. Voce ja pode voltar ao login.");
      setStep(4);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form
        onSubmit={step === 1 ? handleRequestCode : step === 2 ? handleVerifyCode : handleReset}
        className="login-card"
      >
        <div className="login-brand">
          <div className="logo-circle">G</div>
          <div className="brand-text">
            <h1>Recuperar senha</h1>
            <p className="subtitle">
              {step === 1 && "Informe seu e-mail para receber o codigo"}
              {step === 2 && "Digite o codigo enviado para o seu e-mail"}
              {step === 3 && "Defina a nova senha para concluir"}
              {step === 4 && "Fluxo concluido"}
            </p>
          </div>
        </div>

        {msg && <div className={`alert ${step === 4 ? "success" : "info"}`}>{msg}</div>}

        {step === 1 && (
          <>
            <label className="field">
              <span>E-mail</span>
              <input
                type="email"
                placeholder="seuemail@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <button className="primary-btn" disabled={loading}>
              {loading ? "Enviando..." : "Enviar codigo"}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <label className="field">
              <span>E-mail</span>
              <input type="email" value={email} readOnly />
            </label>
            <label className="field">
              <span>Codigo recebido</span>
              <input
                type="text"
                placeholder="Digite o codigo"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                required
              />
            </label>
            <button className="primary-btn" disabled={loading}>
              {loading ? "Validando..." : "Validar codigo"}
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <label className="field">
              <span>E-mail</span>
              <input type="email" value={email} readOnly />
            </label>
            <label className="field">
              <span>Codigo validado</span>
              <input type="text" value={code} readOnly />
            </label>
            <label className="field">
              <span>Nova senha</span>
              <input
                type="password"
                placeholder="Digite a nova senha"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                maxLength={10}
                autoComplete="new-password"
                required
              />
            </label>
            <button className="primary-btn" disabled={loading}>
              {loading ? "Atualizando..." : "Salvar nova senha"}
            </button>
          </>
        )}

        {step === 4 && (
          <button type="button" className="primary-btn" onClick={() => navigate("/login")}>
            Voltar ao login
          </button>
        )}

        {step < 4 && (
          <div className="footer-note">
            <a className="forgot-link" href="/login" onClick={(e) => { e.preventDefault(); navigate("/login"); }}>
              Voltar ao login
            </a>
          </div>
        )}
      </form>
    </div>
  );
}
