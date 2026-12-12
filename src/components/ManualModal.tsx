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

type ManualTab = "voz" | "emocion" | "lexico" | "maestros" | "cierre";

export function ManualModal({
  open,
  closureChecks,
  onToggleClosureCheck,
  onClose,
}: ManualModalProps) {
  const [tab, setTab] = useState<ManualTab>("voz");

  if (!open) return null;

  const completedCount = CLOSURE_TESTS.filter((item) =>
    Boolean(closureChecks[item.id])
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-piedra bg-hoja shadow-flotante">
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
                Manual de estilo de Moris Polanco (v1.9)
              </h2>
              <p className="text-xs text-tinta/60">
                La escritura que conmueve · Norma panhispánica y español de Guatemala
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

        {/* 5 pestañas */}
        <div className="flex flex-wrap gap-1 border-b border-piedra bg-pergamino/55 px-6 py-2.5">
          {[
            { id: "voz" as const, label: "Voz y Guatemala" },
            { id: "emocion" as const, label: "Emoción (E-1 a E-30)" },
            { id: "lexico" as const, label: "Léxico y calcos" },
            { id: "maestros" as const, label: "Los maestros" },
            {
              id: "cierre" as const,
              label: `7 pasadas y cierre (${completedCount}/${CLOSURE_TESTS.length})`,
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
              {MANUAL_SECTIONS.vozYGuatemala.map((sec) => (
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

          {tab === "emocion" && (
            <div className="space-y-4">
              {MANUAL_SECTIONS.reglaDeOroYRecursos.map((sec) => (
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

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {MANUAL_SECTIONS.treintaReglas.map((bloque) => (
                  <div
                    key={bloque.grupo}
                    className="rounded-xl border border-piedra bg-white p-4"
                  >
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-violeta">
                      {bloque.grupo}
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-tinta/85">
                      {bloque.reglas.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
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

          {tab === "maestros" && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-tinta/70">
                Diez pasajes cotejados palabra por palabra (Cap. 19). Copiar a
                mano cinco a quince líneas de un maestro, contar sus frases y
                marcar dónde no escribió un adjetivo sigue siendo el método más
                rápido del taller.
              </p>
              <div className="overflow-hidden rounded-xl border border-piedra bg-white">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-piedra bg-pergamino/60 text-tinta/75">
                      <th className="px-4 py-2.5 font-semibold">Autor</th>
                      <th className="px-4 py-2.5 font-semibold">Obra</th>
                      <th className="px-4 py-2.5 font-semibold">Qué enseña</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-piedra">
                    {MANUAL_SECTIONS.maestros.map((m) => (
                      <tr key={`${m.autor}-${m.obra}`}>
                        <td className="px-4 py-2.5 font-semibold text-tinta">
                          {m.autor}
                        </td>
                        <td className="px-4 py-2.5 italic text-tinta/80">
                          {m.obra}
                        </td>
                        <td className="px-4 py-2.5 text-tinta/80">
                          {m.leccion}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2">
                <h3 className="text-sm font-semibold text-tinta">
                  Capítulo 20 · Enseñanzas de autores contemporáneos (v1.9)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-tinta/70">
                  Principios de taller sin citas de oído (regla 19.10): qué
                  aprender de su oficio sin imitar sus manierismos.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {MANUAL_SECTIONS.maestrosContemporaneos.map((mcItem) => (
                    <div
                      key={mcItem.autor}
                      className="rounded-xl border border-piedra bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <span className="text-sm font-semibold text-tinta">
                          {mcItem.autor}
                        </span>
                        <span className="text-[11px] font-medium text-violeta">
                          {mcItem.eje}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] italic text-tinta/60">
                        {mcItem.obras}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-tinta/85">
                        {mcItem.leccion}
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-snug text-tinta/75">
                        {mcItem.reglas.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "cierre" && (
            <div className="space-y-3">
              <p className="text-xs text-tinta/65">
                Protocolo de las siete pasadas (Cap. 16), pruebas de control e
                inventario personal (Cap. 18). Cada casilla se sincroniza
                automáticamente con PostgreSQL para esta novela.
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
                          {item.code}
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
