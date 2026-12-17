import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Clock3 } from "lucide-react";

import { Wordmark } from "@/components/brand/wordmark";
import { ChatWidget } from "@/components/chat/chat-widget";
import { DashboardProvider } from "@/components/dashboard/dashboard-controls";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { HeaderControls } from "@/components/dashboard/header-controls";
import { ThemeToggle } from "@/components/dashboard/theme-toggle";
import { UserMenu } from "@/components/dashboard/user-menu";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth";
import { TIMEZONE_LABEL } from "@/lib/time";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <DashboardProvider>
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Wordmark className="text-lg" />
              <Badge
                variant="outline"
                className="hidden gap-1 border-border text-[11px] font-normal text-muted-foreground xl:inline-flex"
              >
                <Clock3 className="size-3" />
                {TIMEZONE_LABEL}
              </Badge>
            </div>

            <HeaderControls />

            <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
              <ThemeToggle />
              <Suspense
                fallback={<Skeleton className="h-9 w-28 rounded-full" />}
              >
                <UserActions />
              </Suspense>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Suspense fallback={<DashboardFallback />}>
            <ProtectedContent />
          </Suspense>
        </main>
      </div>
    </DashboardProvider>
  );
}

async function ProtectedContent() {
  await connection();
  await getCurrentUser();
  return (
    <>
      <DashboardClient />
      <ChatWidget />
    </>
  );
}

async function UserActions() {
  await connection();
  const user = await getCurrentUser();
  return <UserMenu email={user.email} />;
}

function DashboardFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-[108px] w-full rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-[156px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-[440px] w-full rounded-2xl" />
    </div>
  );
}
