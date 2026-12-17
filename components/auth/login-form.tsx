"use client";

import { useState } from "react";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { signIn, type AuthState } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthState = {};

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/dashboard";
  const callbackError = searchParams.get("error");
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (!email.trim() || !email.includes("@")) {
      event.preventDefault();
      setClientError("Ingresa un correo electrónico válido.");
      return;
    }
    if (password.length < 6) {
      event.preventDefault();
      setClientError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setClientError(null);
  }

  const errorMessage = clientError ?? state.error ?? callbackError;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          className="h-11 px-3.5"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (clientError) setClientError(null);
          }}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          className="h-11 px-3.5"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (clientError) setClientError(null);
          }}
          required
        />
      </div>
      <Button
        type="submit"
        className="h-11 w-full text-[15px] font-semibold shadow-lg shadow-primary/25"
        disabled={pending}
      >
        {pending && <Loader2 className="animate-spin" />}
        {pending ? "Ingresando…" : "Iniciar sesión"}
      </Button>
    </form>
  );
}
