"use client";

import { CheckCircle2, AlertTriangle, Info, X, XCircle } from "lucide-react";
import type { ToastItem } from "@/types/editorial";

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === "success"
            ? "border-emerald-300 bg-salvia text-tinta"
            : toast.tone === "warning"
              ? "border-amber-300 bg-ambar/95 text-tinta"
              : toast.tone === "error"
                ? "border-red-300 bg-red-50 text-red-900"
                : "border-piedra bg-hoja text-tinta";

        const Icon =
          toast.tone === "success"
            ? CheckCircle2
            : toast.tone === "warning"
              ? AlertTriangle
              : toast.tone === "error"
                ? XCircle
                : Info;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-flotante ${toneClasses}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 opacity-80" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss(toast.id);
                }}
                className="shrink-0 rounded-md border border-tinta/20 bg-white/80 px-2 py-0.5 text-xs font-semibold text-tinta transition hover:bg-white"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded p-0.5 opacity-60 transition hover:opacity-100"
              aria-label="Cerrar notificación"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
