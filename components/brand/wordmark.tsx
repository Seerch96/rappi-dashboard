import { cn } from "@/lib/utils";

export function Wordmark({
  className,
  subtitle,
}: {
  className?: string;
  subtitle?: string;
}) {
  return (
    <span className={cn("inline-flex flex-col", className)}>
      <span className="inline-flex items-baseline gap-1.5 leading-none font-bold tracking-tight">
        <span>rappi</span>
        <span className="text-primary" aria-hidden>
          ·
        </span>
        <span className="font-semibold text-foreground/80">availability</span>
      </span>
      {subtitle && (
        <span className="mt-1.5 text-xs font-normal text-muted-foreground">
          {subtitle}
        </span>
      )}
    </span>
  );
}
