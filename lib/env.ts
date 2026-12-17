import "server-only";

const REQUIRED_ENV_VARS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GEMINI_API_KEY",
] as const;

export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((name) => {
    const value = process.env[name];
    return typeof value !== "string" || value.trim().length === 0;
  });

  if (missing.length > 0) {
    throw new Error(
      `Falta${missing.length === 1 ? "" : "n"} variable${
        missing.length === 1 ? "" : "s"
      } de entorno obligatoria${missing.length === 1 ? "" : "s"}: ${missing.join(
        ", ",
      )}. Configúrala${missing.length === 1 ? "" : "s"} en .env.local (ver .env.example).`,
    );
  }
}
