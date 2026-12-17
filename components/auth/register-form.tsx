"use client";

import { useState } from "react";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { signUp, type AuthState } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
    if (password !== confirmPassword) {
      event.preventDefault();
      setClientError("Las contraseñas no coinciden.");
      return;
    }
    setClientError(null);
  }

  const errorMessage = clientError ?? state.error;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      {state.message && !errorMessage && (
        <Alert>
          <AlertDescription>{state.message}</AlertDescription>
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
          autoComplete="new-password"
          placeholder="Mínimo 6 caracteres"
          className="h-11 px-3.5"
          minLength={6}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (clientError) setClientError(null);
          }}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Repite tu contraseña"
          className="h-11 px-3.5"
          minLength={6}
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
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
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </Button>
    </form>
  );
}
