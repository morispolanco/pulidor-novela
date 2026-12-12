"use client";

import { useState } from "react";
import { Feather, Loader2, BookOpen, Sparkles, History } from "lucide-react";
import type { UserProfile } from "@/types/editorial";

interface AuthScreenProps {
  onAuthenticated: (user: UserProfile, openrouterConfigured: boolean) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        tab === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        user?: UserProfile;
        openrouterConfigured?: boolean;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error ?? "No fue posible completar el acceso.");
        return;
      }

      onAuthenticated(data.user, Boolean(data.openrouterConfigured));
    } catch {
      setError("Error de conexión con el servidor. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-pergamino px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-piedra bg-hoja shadow-hoja lg:grid-cols-12">
        {/* Columna editorial */}
        <div className="flex flex-col justify-between border-b border-piedra bg-pergamino/65 p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violeta text-white shadow-sm">
                <Feather className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-tinta">
                  Pulidor de novela
                </h1>
                <span className="inline-block rounded-full border border-violeta/25 bg-violeta/10 px-2 py-0.5 text-[11px] font-medium text-violeta">
                  Manual v1.8 · Conmover
                </span>
              </div>
            </div>

            <p className="manuscript-serif mt-6 text-base leading-relaxed text-tinta/85">
              Un taller editorial pensado para escritores de ficción que corrigen
              frase por frase bajo el Manual de estilo v1.8 («La escritura que conmueve») y la
              norma panhispánica de la RAE.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-tinta/80">
              <li className="flex items-start gap-2.5">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-violeta" />
                <span>
                  Retoma exactamente donde te quedaste: texto, subrayados, último
                  párrafo y las seis pruebas de cierre.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violeta" />
                <span>
                  Motor dual: análisis con modelos en servidor y respaldo local
                  instantáneo para calcos, ritmo y ortotipografía.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-violeta" />
                <span>
                  Biblioteca personal e historial de versiones persistente en
                  PostgreSQL, con exportación vectorial a PDF.
                </span>
              </li>
            </ul>
          </div>

          <p className="mt-8 text-xs text-tinta/55">
            Al crear tu cuenta, recibirás el manuscrito de prueba «Capítulo 1. El
            expediente incompleto» listo para subrayar y pulir.
          </p>
        </div>

        {/* Columna formulario */}
        <div className="p-8 lg:col-span-7">
          <div className="inline-flex rounded-xl border border-piedra bg-pergamino p-1">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError(null);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === "login"
                  ? "bg-hoja text-tinta shadow-sm"
                  : "text-tinta/65 hover:text-tinta"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === "register"
                  ? "bg-hoja text-tinta shadow-sm"
                  : "text-tinta/65 hover:text-tinta"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <h2 className="mt-6 text-xl font-semibold text-tinta">
            {tab === "login"
              ? "Accede a tu mesa de trabajo"
              : "Abre tu biblioteca de novelas"}
          </h2>
          <p className="mt-1 text-sm text-tinta/65">
            {tab === "login"
              ? "Introduce tus credenciales para restaurar tu último manuscrito."
              : "Regístrate como autor para guardar novelas, subrayados y versiones."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {tab === "register" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-sm font-medium text-tinta"
                >
                  Nombre de autor
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej.: Elena Morales"
                  className="w-full rounded-xl border border-piedra bg-white px-3.5 py-2.5 text-sm text-tinta outline-none transition focus:border-violeta focus:ring-2 focus:ring-violeta/20"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-medium text-tinta"
              >
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="autor@ejemplo.com"
                className="w-full rounded-xl border border-piedra bg-white px-3.5 py-2.5 text-sm text-tinta outline-none transition focus:border-violeta focus:ring-2 focus:ring-violeta/20"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-medium text-tinta"
              >
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  tab === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo seis caracteres"
                className="w-full rounded-xl border border-piedra bg-white px-3.5 py-2.5 text-sm text-tinta outline-none transition focus:border-violeta focus:ring-2 focus:ring-violeta/20"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violeta px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-violeta/90 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {tab === "login" ? "Entrar al taller" : "Crear cuenta y comenzar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
