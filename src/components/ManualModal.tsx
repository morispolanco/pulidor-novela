"use client";

import { useState } from "react";
import { BookMarked, CheckSquare, Square, X } from "lucide-react";
import { CLOSURE_TESTS, MANUAL_SECTIONS } from "@/lib/manual-content";
import type { ClosureChecks } from "@/types/editorial";

interface ManualModalProps {
  open: boolean;
  closureChecks: ClosureChecks;
  onToggleClosureCheck: (id: string) => void;
  onClose: () => void;
}

type ManualTab = "voz" | "lexico" | "ritmo" | "cierre";

export function ManualModal({
  open,
  closureChecks,
  onToggleClosureCheck,
  onClose,
}: ManualModalProps) {
  const [tab, setTab] = useState<ManualTab>("voz");

  if (!open) return null;

  const completedCount = CLOSURE_TESTS.filter(
    (item) => Boolean(closureChecks[item.id])
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-piedra bg-hoja shadow-flotante">
        <div className="flex items-center justify-between border-b border-piedra px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violeta/12 text-violeta">
              <BookMarked className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="manual-modal-title"
                className="text-base font-semibold text-tinta"
              >
                Manual de estilo literario (v1.0)
              </h2>
              <p className="text-xs text-tinta/60">
                Estética de la «narrativa de deslinde» · Norma panhispánica RAE y ASALE
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-tinta/50 transition hover:bg-pergamino hover:text-tinta"
            aria-label="Cerrar manual"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 pestañas */}
        <div className="flex flex-wrap gap-1 border-b border-piedra bg-pergamino/55 px-6 py-2.5">
          {[
            { id: "voz" as const, label: "Voz y pilares" },
            { id: "lexico" as const, label: "Léxico y calcos" },
            { id: "ritmo" as const, label: "Ritmo y diálogos RAE" },
            {
              id: "cierre" as const,
              label: `6 pruebas de cierre (${completedCount}/6)`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                tab === item.id
                  ? "bg-violeta text-white shadow-sm"
                  : "text-tinta/70 hover:bg-hoja hover:text-tinta"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === "voz" && (
            <div className="space-y-4">
              {MANUAL_SECTIONS.vozYPilares.map((sec) => (
                <div
                  key={sec.section}
                  className="rounded-xl border border-piedra bg-white p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-violeta/10 px-2 py-0.5 text-xs font-semibold text-violeta">
                      {sec.section}
                    </span>
                    <h3 className="text-sm font-semibold text-tinta">
                      {sec.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-tinta/80">
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === "lexico" && (
            <div className="overflow-hidden rounded-xl border border-piedra bg-white">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-piedra bg-pergamino/60 text-tinta/75">
                    <th className="px-4 py-2.5 font-semibold">Evitar</th>
                    <th className="px-4 py-2.5 font-semibold">Preferir</th>
                    <th className="px-4 py-2.5 font-semibold">Ref.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-piedra">
                  {MANUAL_SECTIONS.lexicoYCalcos.map((row) => (
                    <tr key={row.avoid}>
                      <td className="px-4 py-2.5 text-tinta/75">{row.avoid}</td>
                      <td className="px-4 py-2.5 font-medium text-tinta">
                        {row.prefer}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-violeta">
                        {row.ref}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "ritmo" && (
            <div className="space-y-4">
              {MANUAL_SECTIONS.ritmoYDialogos.map((sec) => (
                <div
                  key={sec.section}
                  className="rounded-xl border border-piedra bg-white p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-violeta/10 px-2 py-0.5 text-xs font-semibold text-violeta">
                      {sec.section}
                    </span>
                    <h3 className="text-sm font-semibold text-tinta">
                      {sec.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-tinta/80">
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === "cierre" && (
            <div className="space-y-3">
              <p className="text-xs text-tinta/65">
                Lista de verificación persistente para esta novela. Cada casilla
                se sincroniza automáticamente con PostgreSQL.
              </p>
              {CLOSURE_TESTS.map((item) => {
                const checked = Boolean(closureChecks[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleClosureCheck(item.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                      checked
                        ? "border-emerald-300 bg-salvia/55"
                        : "border-piedra bg-white hover:border-violeta/40"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-tinta/40" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-violeta">
                          Prueba {item.number}
                        </span>
                        <span className="text-sm font-semibold text-tinta">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-tinta/85">
                        {item.question}
                      </p>
                      <p className="mt-1 text-xs text-tinta/60">
                        {item.criterion}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
