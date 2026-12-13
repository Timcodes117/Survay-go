import { Eye } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Top bar of the public form: form name on the left, status on the right. */
export function PublicFormHeader({
  title,
  status,
  className,
}: {
  title: string;
  status?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("border-b border-border/70", className)}>
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <p className="truncate text-base font-bold sm:text-lg">{title}</p>
        {status ? (
          <p className="shrink-0 text-sm text-muted-foreground">{status}</p>
        ) : null}
      </div>
    </header>
  );
}

export function PublicFormFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "border-t border-border/70 py-6 text-center text-xs text-muted-foreground",
        className,
      )}
    >
      Powered by{" "}
      <Link href="/" className="!font-[TurretRoad] text-foreground">
        Survay Go
      </Link>
    </footer>
  );
}

export function PreviewBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
      <Eye className="size-4" />
      Preview of your draft. Submissions aren&apos;t saved.
    </div>
  );
}

export function SubmitError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  );
}
