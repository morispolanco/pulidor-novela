"use client";

import {
  Sparkles,
  BookA,
  Repeat2,
  Maximize2,
  Minimize2,
  PencilLine,
  HelpCircle,
  Highlighter,
} from "lucide-react";

export type FloatingAction =
  | "estilo"
  | "lexico"
  | "parafrasis"
  | "ampliacion"
  | "reduccion"
  | "editar"
  | "aclaracion"
  | "subrayar";

interface FloatingToolbarProps {
  visible: boolean;
  top: number;
  left: number;
  onAction: (action: FloatingAction) => void;
}

export function FloatingToolbar({
  visible,
  top,
  left,
  onAction,
}: FloatingToolbarProps) {
  if (!visible) return null;

  const actions: Array<{
    id: FloatingAction;
    label: string;
    icon: typeof Sparkles;
    accent?: boolean;
  }> = [
    { id: "estilo", label: "Mejorar estilo", icon: Sparkles, accent: true },
    { id: "lexico", label: "Mejora léxica", icon: BookA },
    { id: "parafrasis", label: "Paráfrasis", icon: Repeat2 },
    { id: "ampliacion", label: "Ampliación", icon: Maximize2 },
    { id: "reduccion", label: "Reducción", icon: Minimize2 },
    { id: "editar", label: "Editar frase", icon: PencilLine },
    { id: "aclaracion", label: "Pedir aclaración", icon: HelpCircle },
    { id: "subrayar", label: "Subrayar", icon: Highlighter },
  ];

  return (
    <div
      style={{ top, left }}
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-40 flex max-w-[92vw] -translate-x-1/2 -translate-y-full flex-wrap items-center justify-center gap-1 rounded-xl border border-tinta/15 bg-tinta px-1.5 py-1.5 text-white shadow-flotante sm:max-w-[660px]"
      role="toolbar"
      aria-label="Acciones sobre el pasaje seleccionado"
    >
      {actions.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onAction(item.id)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              item.accent
                ? "bg-violeta text-white hover:bg-violeta/90"
                : "text-white/90 hover:bg-white/15"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
