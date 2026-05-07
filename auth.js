// auth.js ou auth.ts
export const isAuthenticated = () => {
  const token = localStorage.getItem("token");
  // Aqui você pode validar mais, como expiração do token se quiser
  return !!token;
};
