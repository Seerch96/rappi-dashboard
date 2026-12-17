import { Suspense } from "react";
import type { Metadata } from "next";
import { LogOut } from "lucide-react";

import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <main className="flex-1 p-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}>
        <DashboardHeader />
      </Suspense>
    </main>
  );
}

async function DashboardHeader() {
  const user = await getCurrentUser();

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>
      <form action={signOut}>
        <Button type="submit" variant="outline">
          <LogOut />
          Salir
        </Button>
      </form>
    </div>
  );
}
