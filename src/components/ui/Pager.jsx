// src/components/Pager.jsx
import React from "react";

export default function Pager({ page, pageSize, total, onPageChange }) {
  if (!total) return null;

  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
      <small>
        Mostrando {(page - 1) * pageSize + 1}
        {" - "}
        {Math.min(page * pageSize, total)} de {total}
      </small>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          ◀ Anterior
        </button>
        <span>Página {page}</span>
        <button onClick={() => onPageChange(page + 1)} disabled={page >= lastPage}>
          Próxima ▶
        </button>
      </div>
    </div>
  );
}
