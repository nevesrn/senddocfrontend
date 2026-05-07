const API_URL = import.meta.env.VITE_API_URL || "https://localhost:7119";

// 🔒 Recupera token salvo
function getToken() {
  return localStorage.getItem("token");
}

// ❌ Remove token e redireciona para login
function logout() {
  localStorage.removeItem("token");
  window.location.href = "/login"; // ajuste se sua rota for diferente
}

// 🧠 Tratamento de resposta
async function handleResponse(response) {
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      logout(); // token inválido/expirado
      throw new Error("Sessão expirada. Faça login novamente.");
    }

    const errorText = await response.text();
    throw new Error(errorText || "Erro na requisição");
  }

  // Retorna JSON (se houver)
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return response.json();
  }

  return response;
}

// 🌐 Métodos

export async function apiGet(path, useToken = true) {
  const headers = {};

  if (useToken) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, { headers });
  return handleResponse(response);
}

export async function apiPost(path, data = {}, useToken = true) {
  const headers = { "Content-Type": "application/json" };

  if (useToken) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });

  return handleResponse(response);
}

export async function apiPut(path, data = {}, useToken = true) {
  const headers = { "Content-Type": "application/json" };

  if (useToken) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });

  return handleResponse(response);
}

export async function apiDelete(path, useToken = true) {
  const headers = {};

  if (useToken) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: "DELETE",
    headers,
  });

  return handleResponse(response);
}
