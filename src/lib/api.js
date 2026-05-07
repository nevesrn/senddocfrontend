// src/lib/api.js
const rawBase = import.meta.env.VITE_API_URL || "";
export const API_BASE = rawBase.replace(/\/+$/, ""); // tira barras no fim

export function getRangeDays(days) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - (days - 1));
  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return { from: fmt(from), to: fmt(to) };
}

export async function apiFetch(path, opts = {}) {
  const token = localStorage.getItem("token");
  const headers = { Accept: "application/json", ...(opts.headers || {}) };
  if (!headers["Content-Type"] && opts.body) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // garantir sempre prefixo
  let url = path;
  if (!path.startsWith("http")) {
    if (!path.startsWith("/")) path = "/" + path;
    url = `${API_BASE}${path}`;
  }

  let res;
  try {
    res = await fetch(url, { ...opts, headers });
  } catch (e) {
    throw new Error(`Falha de rede ao chamar ${url}: ${e?.message || e}`);
  }

  if (res.status === 401) {
    // sessÃ£o expirada ou invÃ¡lida: limpa token e redireciona para login
    try { localStorage.removeItem("token"); } catch {}
    try { window.location.replace("/login"); } catch {}
    throw new Error("NÃ£o autorizado (401)");
  }

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} - ${txt}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

// Baixa arquivo (blob) com Authorization e dispara download
export async function apiDownload(path, suggestedName, opts = {}) {
  const onStatus = (opts && opts.onStatus) ? opts.onStatus : (()=>{});
  const method = (opts && opts.method) ? String(opts.method).toUpperCase() : 'GET';
  const body = opts && opts.body ? opts.body : undefined;
  const token = localStorage.getItem("token");
  const headers = { Accept: "*/*" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let url = path;
  if (!path.startsWith("http")) {
    if (!path.startsWith("/")) path = "/" + path;
    url = `${API_BASE}${path}`;
  }

  onStatus('preparing');
  const init = { method, headers };
  if (body !== undefined) {
    // Se já for FormData/URLSearchParams ou string, manda como está; senão JSON
    const isFormLike = (typeof FormData !== 'undefined' && body instanceof FormData) || (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams);
    if (!isFormLike && typeof body === 'object') {
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    } else {
      init.body = body;
    }
  }
  const res = await fetch(url, init);
  if (res.status === 401) {
    try { localStorage.removeItem("token"); } catch {}
    try { window.location.replace("/login"); } catch {}
    throw new Error("NÃ£o autorizado (401)");
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} - ${txt}`);
  }
  onStatus('downloading');
  const blob = await res.blob();
  let filename = suggestedName || "download";
  try {
    const cd = res.headers.get('content-disposition') || res.headers.get('Content-Disposition');
    const m = cd && cd.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
    const raw = decodeURIComponent(m?.[1] || m?.[2] || "");
    if (raw) filename = raw;
  } catch {}
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  onStatus('done');
}

