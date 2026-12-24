"use client";

import {
  FileText,
  ListChecks,
  Loader2,
  type LucideIcon,
  Plus,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  createContext,
  Fragment,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { GoogleImportDialog } from "@/components/import/google-import-dialog";
import { BottomSheet, BottomSheetOption } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { showToast } from "@/contexts/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { api, errorMessage } from "@/lib/services";

type Choice = "blank" | "plan" | "sample" | "import";

interface NewFormValue {
  /** What is being created right now, to show a spinner on its button. */
  busy: Choice | null;
  start: (choice: Choice, title?: string) => void;
  openSheet: () => void;
}

const NewFormContext = createContext<NewFormValue | null>(null);

export function useNewForm() {
  const value = useContext(NewFormContext);
  if (!value) throw new Error("useNewForm needs <NewFormProvider>");
  return value;
}

const OPTIONS: Array<{
  id: Choice;
  label: string;
  hint: string;
  Icon?: LucideIcon;
}> = [
  {
    id: "blank",
    label: "Blank form",
    hint: "Start from an empty page",
    Icon: FileText,
  },
  {
    id: "plan",
    label: "Plan with AI",
    hint: "Talk or type, it builds the pages",
    Icon: Sparkles,
  },
  {
    id: "sample",
    label: "Sample survey",
    hint: "Three pages to pick apart",
    Icon: ListChecks,
  },
  {
    id: "import",
    label: "Import from Google Forms",
    hint: "Review questions before adding",
  },
];

/** Phones lead with the planner. */
const PHONE_ORDER: Choice[] = ["plan", "blank", "sample", "import"];

export const GoogleGlyph = ({ className }: { className?: string }) => (
  <Image
    src="/brand/google.svg"
    alt=""
    width={18}
    height={18}
    className={className ?? "size-4"}
  />
);

/**
 * Creating a form from anywhere in the workspace: the header button, the
 * phone sheet, empty states and search all share this one flow.
 */
export function NewFormProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Choice | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const start = useCallback(
    async (choice: Choice, title?: string) => {
      setSheetOpen(false);
      if (choice === "import") {
        setImporting(true);
        return;
      }
      setBusy(choice);
      try {
        const form = await api.forms.create({
          template: choice === "sample" ? "sample" : "blank",
          title: title ?? (choice === "sample" ? "Sample survey" : undefined),
        });
        router.push(
          `/dashboard/${form.id}/editor${choice === "plan" ? "?plan=1" : ""}`,
        );
      } catch (error) {
        showToast(errorMessage(error));
      } finally {
        setBusy(null);
      }
    },
    [router],
  );

  const value = useMemo(
    () => ({
      busy,
      start: (choice: Choice, title?: string) => void start(choice, title),
      openSheet: () => setSheetOpen(true),
    }),
    [busy, start],
  );

  return (
    <NewFormContext.Provider value={value}>
      {children}
      <BottomSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="New form"
      >
        {PHONE_ORDER.map((id) => {
          const option = OPTIONS.find((item) => item.id === id);
          if (!option) return null;
          return (
            <BottomSheetOption
              key={id}
              icon={option.Icon ? <option.Icon /> : <GoogleGlyph />}
              tone={id === "plan" ? "primary" : undefined}
              label={option.label}
              hint={option.hint}
              disabled={!!busy}
              trailing={
                id === "import" ? <Chip tone="warn">Beta</Chip> : undefined
              }
              onSelect={() => value.start(id)}
            />
          );
        })}
      </BottomSheet>
      <GoogleImportDialog
        open={importing}
        onOpenChange={setImporting}
        target={{
          mode: "new",
          onCreate: ({ title, pages }) => api.forms.create({ title, pages }),
        }}
      />
    </NewFormContext.Provider>
  );
}

/** Opens a menu on desktop and a sheet on phones. */
export function NewFormButton({ className }: { className?: string }) {
  const { busy, start, openSheet } = useNewForm();
  const isPhone = useIsMobile();
  const icon = busy ? <Loader2 className="animate-spin" /> : <Plus />;

  if (isPhone) {
    return (
      <Button className={className} disabled={!!busy} onClick={openSheet}>
        {icon} New form
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className={className} disabled={!!busy}>
          {icon} New form
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[340px] rounded-[18px] p-2">
        {OPTIONS.map((option) => (
          <Fragment key={option.id}>
            {option.id === "import" ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem
              className="gap-3 rounded-[10px] p-2.5"
              onSelect={() => start(option.id)}
            >
              <span
                className={
                  option.id === "plan"
                    ? "grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary-soft text-primary-text"
                    : "grid size-9 shrink-0 place-items-center rounded-[10px] bg-muted"
                }
              >
                {option.Icon ? (
                  <option.Icon className="size-4" />
                ) : (
                  <GoogleGlyph />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {option.hint}
                </span>
              </span>
              {option.id === "import" ? <Chip tone="warn">Beta</Chip> : null}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Round button that floats over lists on phones. */
export function NewFormFab() {
  const { busy, openSheet } = useNewForm();
  return (
    <Button
      onClick={openSheet}
      disabled={!!busy}
      className="fixed right-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 h-[52px] rounded-full px-5 shadow-pop sm:hidden"
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Plus className="size-4" />
      )}
      New form
    </Button>
  );
}
