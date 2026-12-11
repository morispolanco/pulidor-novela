"use client";

import { useRef, useState } from "react";
import {
  BookOpen,
  Copy,
  FileJson,
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
} from "lucide-react";
import type { NovelSummary } from "@/types/editorial";
import { formatRelativeDate } from "@/lib/text-utils";

interface NovelsModalProps {
  open: boolean;
  novels: NovelSummary[];
  currentNovelId: string | null;
  onClose: () => void;
  onSelectNovel: (id: string) => void;
  onCreateNovel: (title: string) => Promise<void>;
  onDuplicateNovel: (id: string) => Promise<void>;
  onRenameNovel: (id: string, newTitle: string) => Promise<void>;
  onRequestDeleteNovel: (novel: NovelSummary) => void;
  onImportJsonBackup: (file: File) => Promise<void>;
}

export function NovelsModal({
  open,
  novels,
  currentNovelId,
  onClose,
  onSelectNovel,
  onCreateNovel,
  onDuplicateNovel,
  onRenameNovel,
  onRequestDeleteNovel,
  onImportJsonBackup,
}: NovelsModalProps) {
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim() || "Nuevo manuscrito";
    setBusyId("create");
    try {
      await onCreateNovel(title);
      setNewTitle("");
      setCreating(false);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRenameSubmit(id: string) {
    const clean = renameDraft.trim();
    if (!clean) {
      setRenamingId(null);
      return;
    }
    setBusyId(id);
    try {
      await onRenameNovel(id, clean);
      setRenamingId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="novels-modal-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-piedra bg-hoja shadow-flotante">
        <div className="flex items-center justify-between border-b border-piedra px-6 py-4">
          <div>
            <h2
              id="novels-modal-title"
              className="text-base font-semibold text-tinta"
            >
              Mis novelas
            </h2>
            <p className="text-xs text-tinta/60">
              Retoma cualquier manuscrito exactamente en el punto donde lo dejaste.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-tinta/50 transition hover:bg-pergamino hover:text-tinta"
            aria-label="Cerrar biblioteca"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Barra de acciones de biblioteca */}
        <div className="flex flex-wrap items-center gap-2 border-b border-piedra bg-pergamino/50 px-6 py-3">
          {!creating ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violeta px-3.5 py-2 text-xs font-medium text-white transition hover:bg-violeta/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva novela
            </button>
          ) : (
            <form
              onSubmit={handleCreateSubmit}
              className="flex flex-1 flex-wrap items-center gap-2"
            >
              <input
                type="text"
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Título de la nueva novela…"
                className="min-w-[200px] flex-1 rounded-xl border border-piedra bg-white px-3 py-1.5 text-xs text-tinta outline-none focus:border-violeta"
              />
              <button
                type="submit"
                disabled={busyId === "create"}
                className="rounded-xl bg-violeta px-3 py-1.5 text-xs font-medium text-white hover:bg-violeta/90 disabled:opacity-60"
              >
                Crear
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setNewTitle("");
                }}
                className="rounded-xl border border-piedra bg-hoja px-3 py-1.5 text-xs font-medium text-tinta hover:bg-pergamino"
              >
                Cancelar
              </button>
            </form>
          )}

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void onImportJsonBackup(file);
                e.target.value = "";
              }
            }}
          />
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-piedra bg-hoja px-3.5 py-2 text-xs font-medium text-tinta transition hover:bg-pergamino"
          >
            <FileJson className="h-3.5 w-3.5 text-violeta" />
            Importar respaldo .json
          </button>
        </div>

        {/* Lista de novelas */}
        <div className="flex-1 overflow-y-auto p-6">
          {novels.length === 0 ? (
            <p className="py-10 text-center text-sm text-tinta/60">
              Aún no tienes novelas guardadas en tu biblioteca.
            </p>
          ) : (
            <div className="space-y-2.5">
              {novels.map((novel) => {
                const isActive = novel.id === currentNovelId;
                const isRenaming = renamingId === novel.id;

                return (
                  <div
                    key={novel.id}
                    className={`rounded-xl border p-4 transition ${
                      isActive
                        ? "border-violeta/45 bg-violeta/[0.04]"
                        : "border-piedra bg-white hover:border-tinta/25"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              autoFocus
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  void handleRenameSubmit(novel.id);
                                } else if (e.key === "Escape") {
                                  setRenamingId(null);
                                }
                              }}
                              className="w-full rounded-lg border border-violeta bg-white px-2.5 py-1 text-sm font-medium text-tinta outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRenameSubmit(novel.id)}
                              className="rounded-lg bg-violeta p-1.5 text-white"
                              aria-label="Guardar título"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectNovel(novel.id);
                                onClose();
                              }}
                              className="truncate text-left text-sm font-semibold text-tinta hover:text-violeta"
                            >
                              {novel.title}
                            </button>
                            {isActive && (
                              <span className="rounded-full bg-violeta/15 px-2 py-0.5 text-[10px] font-semibold text-violeta">
                                Abierta
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-tinta/60">
                          <span>{novel.word_count} palabras</span>
                          <span>·</span>
                          <span>{novel.applied_count} mejoras aplicadas</span>
                          <span>·</span>
                          <span>
                            Última edición: {formatRelativeDate(novel.updated_at)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectNovel(novel.id);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta hover:bg-pergamino"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-violeta" />
                            Abrir
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === novel.id}
                          onClick={() => {
                            setRenamingId(novel.id);
                            setRenameDraft(novel.title);
                          }}
                          className="rounded-lg p-1.5 text-tinta/60 transition hover:bg-pergamino hover:text-tinta"
                          title="Renombrar"
                          aria-label="Renombrar novela"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === novel.id}
                          onClick={async () => {
                            setBusyId(novel.id);
                            try {
                              await onDuplicateNovel(novel.id);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-lg p-1.5 text-tinta/60 transition hover:bg-pergamino hover:text-tinta"
                          title="Duplicar"
                          aria-label="Duplicar novela"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === novel.id}
                          onClick={() => onRequestDeleteNovel(novel)}
                          className="rounded-lg p-1.5 text-tinta/60 transition hover:bg-red-50 hover:text-red-700"
                          title="Eliminar"
                          aria-label="Eliminar novela"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
