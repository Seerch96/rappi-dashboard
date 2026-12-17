import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthCard, AuthLink } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default function LoginPage() {
  return (
    <AuthCard
      title="Bienvenido de vuelta"
      subtitle="Inicia sesión para ver la disponibilidad de tiendas."
      footer={
        <>
          ¿No tienes cuenta? <AuthLink href="/register">Regístrate</AuthLink>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-56 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
