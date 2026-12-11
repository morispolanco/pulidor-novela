# Pulidor de novela

Taller editorial full-stack para escritores de ficción basado en el *Manual de estilo literario (v1.0 · Estética de la «narrativa de deslinde»)*. Construido con **Next.js (App Router)**, **React**, **Tailwind CSS** y **PostgreSQL (Neon)** para Node 22.x, listo para desplegar en **Vercel**.

## Requisitos previos

- Cuenta en [Neon](https://neon.tech) con una base de datos PostgreSQL.
- Cuenta en [Vercel](https://vercel.com) (o Node.js 22.x en local).
- Opcional: clave de API de [OpenRouter](https://openrouter.ai) para análisis asistido por modelos de lenguaje. Si `OPENROUTER_API_KEY` no está definida, la aplicación utiliza automáticamente el motor local inteligente sin errores.

## Variables de entorno

Configura las siguientes variables en **Vercel → Project Settings → Environment Variables** (o en `.env.local` para desarrollo local):

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `DATABASE_URL` | Sí | Cadena de conexión a Neon PostgreSQL (`sslmode=require`). |
| `AUTH_SECRET` | Sí | Cadena aleatoria larga para firmar las cookies de sesión (`httpOnly`, `SameSite=Lax`, `Secure` en producción). |
| `OPENROUTER_API_KEY` | No | Clave de OpenRouter consumida solo desde `/api/analyze`. Nunca se expone en el cliente. |

## Esquema de base de datos

Las tablas `users`, `novels` y `novel_versions` se crean automáticamente en la primera petición a la base de datos. Si prefieres ejecutar la migración de forma manual, utiliza el archivo `sql/schema.sql`.

## Desarrollo local

```bash
npm install
cp .env.example .env.local
# Completa DATABASE_URL y AUTH_SECRET en .env.local
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

## Despliegue en Vercel

1. Sube este proyecto a un repositorio de GitHub, GitLab o Bitbucket (o despliega con `vercel`).
2. Importa el proyecto en Vercel (detectará `vercel.json` con `{"framework": "nextjs"}` y Node `22.x`).
3. Añade `DATABASE_URL`, `AUTH_SECRET` y, si lo deseas, `OPENROUTER_API_KEY`.
4. Pulsa **Deploy**.
