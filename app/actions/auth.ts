"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error?: string;
  message?: string;
};

type AuthErrorLike = {
  name?: string;
  status?: number;
  code?: string;
  message?: string;
  cause?: { code?: string; message?: string };
};

const NETWORK_CODES = new Set([
  "ETIMEDOUT",
  "ENOTFOUND",
  "ECONNRESET",
  "ECONNREFUSED",
  "EAI_AGAIN",
  "EPIPE",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);

const ERROR_CODE_MESSAGES: Record<string, string> = {
  user_already_exists:
    "Ya existe una cuenta con este correo. Inicia sesión o usa otro correo.",
  weak_password:
    "La contraseña es demasiado débil. Usa al menos 6 caracteres.",
  email_address_invalid: "El correo electrónico no es válido.",
  over_email_send_rate_limit:
    "Se alcanzó el límite de envíos de correo. Espera unos minutos e intenta de nuevo.",
  email_not_confirmed:
    "Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.",
  invalid_credentials: "Correo o contraseña incorrectos.",
};

const NETWORK_MESSAGE =
  "No se pudo conectar con Supabase desde el servidor. Revisa la conexión y las variables de entorno.";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validateCredentials(email: string, password: string) {
  if (!email || !email.includes("@")) {
    return "Ingresa un correo electrónico válido.";
  }
  if (password.length < 6) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  return null;
}

function sanitizeForLog(text: string | undefined, email: string) {
  if (!text) return "";
  let safe = text;
  if (email) {
    safe = safe.split(email).join("[correo]");
  }
  safe = safe.replace(/[^\s"'<>]+@[^\s"'<>]+/g, "[correo]");
  return safe.slice(0, 500);
}

function toAuthErrorLike(error: unknown): AuthErrorLike {
  if (error && typeof error === "object") {
    return error as AuthErrorLike;
  }
  return { message: typeof error === "string" ? error : undefined };
}

function logAuthError(operation: string, error: unknown, email: string) {
  const details = toAuthErrorLike(error);
  console.error("[auth] Supabase auth error", {
    operation,
    name: details.name ?? null,
    status: details.status ?? null,
    code: details.code ?? null,
    message: sanitizeForLog(details.message, email),
    causeCode: details.cause?.code ?? null,
  });
}

function isNetworkError(details: AuthErrorLike) {
  if (details.name === "AuthRetryableFetchError") return true;
  if (details.cause?.code && NETWORK_CODES.has(details.cause.code)) {
    return true;
  }
  const message = (details.message ?? "").toLowerCase();
  return (
    message.includes("fetch failed") ||
    message.includes("etimedout") ||
    message.includes("enotfound") ||
    message.includes("econnrefused") ||
    message.includes("network request failed") ||
    message.includes("socket hang up")
  );
}

function translateAuthError(error: unknown) {
  const details = toAuthErrorLike(error);
  const code = details.code?.toLowerCase();
  const message = (details.message ?? "").toLowerCase();

  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code];
  }
  if (isNetworkError(details)) {
    return NETWORK_MESSAGE;
  }
  if (
    message.includes("invalid login credentials") ||
    message.includes("invalid credentials")
  ) {
    return ERROR_CODE_MESSAGES.invalid_credentials;
  }
  if (
    message.includes("user already registered") ||
    message.includes("already been registered") ||
    message.includes("already exists")
  ) {
    return ERROR_CODE_MESSAGES.user_already_exists;
  }
  if (message.includes("email not confirmed")) {
    return ERROR_CODE_MESSAGES.email_not_confirmed;
  }
  if (
    message.includes("rate limit") ||
    message.includes("too many requests") ||
    message.includes("over_email_send_rate_limit")
  ) {
    return ERROR_CODE_MESSAGES.over_email_send_rate_limit;
  }
  if (
    message.includes("weak password") ||
    message.includes("password should be") ||
    message.includes("password is too weak")
  ) {
    return ERROR_CODE_MESSAGES.weak_password;
  }
  if (
    message.includes("invalid email") ||
    message.includes("unable to validate email") ||
    message.includes("email address is invalid")
  ) {
    return ERROR_CODE_MESSAGES.email_address_invalid;
  }
  return "No se pudo completar la operación. Intenta de nuevo.";
}

function safeNextPath(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "/dashboard";
  return value.startsWith("/dashboard") ? value : "/dashboard";
}

export async function signIn(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = getString(formData, "email");
  const password = getString(formData, "password");
  const next = safeNextPath(formData.get("next"));

  const validationError = validateCredentials(email, password);
  if (validationError) return { error: validationError };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      logAuthError("signIn", error, email);
      return { error: translateAuthError(error) };
    }
  } catch (error) {
    logAuthError("signIn", error, email);
    return { error: translateAuthError(error) };
  }

  redirect(next);
}

export async function signUp(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = getString(formData, "email");
  const password = getString(formData, "password");
  const confirmPassword = getString(formData, "confirmPassword");

  const validationError = validateCredentials(email, password);
  if (validationError) return { error: validationError };
  if (password !== confirmPassword) {
    return { error: "Las contraseñas no coinciden." };
  }

  let data: Awaited<ReturnType<typeof signUpWithSupabase>>["data"] | null = null;
  try {
    const result = await signUpWithSupabase(email, password);
    if (result.error) {
      logAuthError("signUp", result.error, email);
      return { error: translateAuthError(result.error) };
    }
    data = result.data;
  } catch (error) {
    logAuthError("signUp", error, email);
    return { error: translateAuthError(error) };
  }

  if (data?.session) {
    redirect("/dashboard");
  }

  return {
    message: "Revisa tu correo para confirmar tu cuenta.",
  };
}

async function signUpWithSupabase(email: string, password: string) {
  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "http://localhost:3000";

  return supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });
}

export async function signOut() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      logAuthError("signOut", error, "");
    }
  } catch (error) {
    logAuthError("signOut", error, "");
  }
  redirect("/login");
}
