// src/lib/jwt.js
// Decodifica JWT de forma segura (sem validar assinatura no frontend)
export function decodeJwt(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payload = parts[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(payload)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function extractUserFromToken(token) {
  const payload = decodeJwt(token);
  if (!payload || typeof payload !== 'object') return null;
  // Campos comuns: role(s), empresaId, name/email, exp
  const role = payload.role || payload.roles?.[0] || payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
  const empresaId = payload.empresaId ?? payload.Empresa_Id ?? payload.companyId ?? payload.tenantId ?? null;
  const name = payload.name || payload.unique_name || payload.given_name || payload.email || null;
  return { role: role || null, empresaId, name, raw: payload };
}

