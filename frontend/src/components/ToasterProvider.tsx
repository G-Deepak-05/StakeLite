"use client";

import { Toaster, ToastBar, toast } from "react-hot-toast";

export function ToasterProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          background: "#0d1425",
          color: "#f1f5f9",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "12px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
          fontSize: "14px",
          paddingRight: "10px",
        },
        success: {
          duration: 3000,
          iconTheme: { primary: "#10b981", secondary: "#fff" },
        },
        error: {
          duration: 5000,
          iconTheme: { primary: "#ef4444", secondary: "#fff" },
        },
      }}
    >
      {(t) => (
        <ToastBar toast={t}>
          {({ icon, message }) => (
            <>
              {icon}
              {message}
              <button
                onClick={() => toast.dismiss(t.id)}
                aria-label="Dismiss"
                style={{
                  marginLeft: "10px",
                  flexShrink: 0,
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#9ca3af",
                  cursor: "pointer",
                  fontSize: "11px",
                  lineHeight: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ✕
              </button>
            </>
          )}
        </ToastBar>
      )}
    </Toaster>
  );
}
