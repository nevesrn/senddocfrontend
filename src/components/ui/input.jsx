import React from "react";

export function Input({ className = "", ...props }) {
    return (
      <input
        className={`border border-gray-300 px-3 py-2 rounded-xl w-full ${className}`}
        {...props}
      />
    );
  }
  