import { Suspense } from "react";
import type { Metadata } from "next";
import { Clock3, LogOut, Store } from "lucide-react";

import { signOut } from "@/app/actions/auth";
import { ChatWidget } from "@/components/chat/chat-widget";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { ThemeToggle } from "@/components/dashboard/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth";
import { TIMEZONE_LABEL } from "@/lib/time";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md shadow-primary/25">
              <Store className="size-4" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Tiendas visibles</p>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                synthetic_monitoring_visible_stores
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="ml-2 hidden gap-1 text-[11px] font-normal text-muted-foreground md:inline-flex"
          >
            <Clock3 className="size-3" />
            {TIMEZONE_LABEL}
          </Badge>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Suspense
              fallback={<Skeleton className="h-8 w-28 rounded-lg" />}
            >
              <UserActions />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <Suspense fallback={<DashboardFallback />}>
          <ProtectedContent />
        </Suspense>
      </main>
    </div>
  );
}

async function ProtectedContent() {
  await getCurrentUser();
  return (
    <>
      <DashboardClient />
      <ChatWidget />
    </>
  );
}

async function UserActions() {
  const user = await getCurrentUser();

  return (
    <div className="flex items-center gap-2">
      <span
        className="hidden max-w-[180px] truncate text-xs text-muted-foreground lg:inline"
        title={user.email}
      >
        {user.email}
      </span>
      <form action={signOut}>
        <Button type="submit" variant="outline" size="sm">
          <LogOut />
          <span className="hidden sm:inline">Salir</span>
        </Button>
      </form>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-[420px] w-full rounded-xl" />
    </div>
  );
}
