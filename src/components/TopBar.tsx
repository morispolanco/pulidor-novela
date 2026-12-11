"use client";

import { useRef, useState } from "react";
import {
  Feather,
  Library,
  BookMarked,
  Upload,
  ClipboardPaste,
  Save,
  Download,
  LogOut,
  Check,
  Loader2,
  ChevronDown,
  Cpu,
} from "lucide-react";
import { AI_MODELS, type UserProfile } from "@/types/editorial";

interface TopBarProps {
  user: UserProfile;
  saveStatus: "saved" | "saving" | "dirty" | "error";
  selectedModel: string;
  openrouterConfigured: boolean;
  onChangeModel: (modelId: string) => void;
  onOpenNovels: () => void;
  onOpenManual: () => void;
  onUploadFile: (file: File) => void;
  onOpenPaste: () => void;
  onOpenSaveVersion: () => void;
  onOpenExport: () => void;
  onLogout: () => void;
}

export function TopBar({
  user,
  saveStatus,
  selectedModel,
  openrouterConfigured,
  onChangeModel,
  onOpenNovels,
  onOpenManual,
  onUploadFile,
  onOpenPaste,
  onOpenSaveVersion,
  onOpenExport,
  onLogout,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-piedra bg-hoja/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        {/* Identidad y estado */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violeta text-white shadow-sm">
            <Feather className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-tinta sm:text-base">
            Pulidor de novela
          </span>
          <span className="hidden rounded-full border border-violeta/25 bg-violeta/10 px-2.5 py-0.5 text-[11px] font-medium text-violeta md:inline-flex">
            Manual v1.0 · Deslinde
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              saveStatus === "saved"
                ? "border-emerald-200 bg-salvia/80 text-emerald-900"
                : saveStatus === "saving"
                  ? "border-piedra bg-pergamino text-tinta/75"
                  : saveStatus === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-amber-200 bg-ambar/70 text-tinta"
            }`}
          >
            {saveStatus === "saving" ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Guardando…
              </>
            ) : saveStatus === "saved" ? (
              <>
                <Check className="h-3 w-3" />
                Guardado
              </>
            ) : saveStatus === "error" ? (
              "Sin conexión"
            ) : (
              "Cambios pendientes"
            )}
          </span>
        </div>

        {/* Acciones de barra superior */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenNovels}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
          >
            <Library className="h-3.5 w-3.5 text-violeta" />
            <span>Mis novelas</span>
          </button>

          <button
            type="button"
            onClick={onOpenManual}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
          >
            <BookMarked className="h-3.5 w-3.5 text-violeta" />
            <span>Manual</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.json,text/plain,text/markdown,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadFile(file);
                e.target.value = "";
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
            title="Cargar archivo .txt, .md o respaldo .json"
          >
            <Upload className="h-3.5 w-3.5 text-tinta/70" />
            <span>Cargar</span>
          </button>

          <button
            type="button"
            onClick={onOpenPaste}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-tinta/70" />
            <span>Pegar</span>
          </button>

          <button
            type="button"
            onClick={onOpenSaveVersion}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
          >
            <Save className="h-3.5 w-3.5 text-tinta/70" />
            <span className="hidden sm:inline">Guardar versión</span>
            <span className="sm:hidden">Versión</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
          >
            <Download className="h-3.5 w-3.5 text-tinta/70" />
            <span>Exportar</span>
          </button>

          {/* Selector compacto de modelo IA */}
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-pergamino/70 px-2 py-1"
            title={
              openrouterConfigured
                ? "Modelo de IA en servidor (OpenRouter activo con respaldo local)"
                : "Motor local activo (OpenRouter se activará al configurar OPENROUTER_API_KEY en el servidor)"
            }
          >
            <Cpu className="h-3.5 w-3.5 shrink-0 text-violeta" />
            <select
              aria-label="Selector de modelo de IA"
              value={selectedModel}
              onChange={(e) => onChangeModel(e.target.value)}
              className="bg-transparent text-xs font-medium text-tinta outline-none"
            >
              {AI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shortLabel}
                </option>
              ))}
            </select>
          </div>

          {/* Menú de usuario */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violeta/15 text-[11px] font-semibold text-violeta">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[110px] truncate md:inline">
                {user.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-tinta/60" />
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserMenuOpen(false)}
                />
                <div className="absolute right-0 z-50 mt-1.5 w-56 rounded-xl border border-piedra bg-hoja p-1.5 shadow-flotante">
                  <div className="border-b border-piedra px-2.5 py-2">
                    <p className="truncate text-xs font-semibold text-tinta">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-tinta/60">
                      {user.email}
                    </p>
                    <p className="mt-1 text-[11px] text-tinta/55">
                      Motor:{" "}
                      {openrouterConfigured
                        ? "OpenRouter + respaldo local"
                        : "Motor local inteligente"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-red-700 transition hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Cerrar sesión
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
