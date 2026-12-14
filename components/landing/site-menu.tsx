"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";

import { ThemeToggleButtons } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { landingNavItems, landingSite } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

const rowClass =
  "flex min-h-16 w-full items-center justify-between border-b border-border text-[22px] font-medium tracking-tight";

/**
 * Phone navigation: the site links fold into one menu button that opens a
 * full-screen menu. Product expands in place; the CTAs sit at the bottom.
 */
export function SiteMenu({
  logoSrc,
  signedIn,
}: {
  logoSrc: string;
  signedIn: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [productOpen, setProductOpen] = React.useState(false);
  const close = () => setOpen(false);
  const productLinks = landingNavItems.mega.columns.flatMap((c) => c.links);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10 rounded-full bg-muted md:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          className="fixed inset-0 z-[60] flex flex-col bg-background text-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 md:hidden"
          aria-describedby={undefined}
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
            <Link
              href="/"
              onClick={close}
              aria-label={`${landingSite.name} home`}
            >
              <Image
                src={logoSrc}
                alt=""
                width={200}
                height={70}
                className="h-9 w-auto"
              />
            </Link>
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 rounded-full bg-muted"
                aria-label="Close menu"
              >
                <X className="size-5" />
              </Button>
            </Dialog.Close>
          </div>

          <nav
            aria-label="Primary mobile"
            className="flex-1 overflow-y-auto px-4"
          >
            <ul>
              <li>
                <Link
                  href={landingNavItems.about.href}
                  onClick={close}
                  className={rowClass}
                >
                  {landingNavItems.about.label}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  className={rowClass}
                  aria-expanded={productOpen}
                  onClick={() => setProductOpen((v) => !v)}
                >
                  {landingNavItems.mega.label}
                  <span className="grid size-8 place-items-center rounded-full bg-muted">
                    <ChevronDown
                      className={cn(
                        "size-4 transition-transform",
                        productOpen && "rotate-180",
                      )}
                      aria-hidden
                    />
                  </span>
                </button>
                {productOpen && (
                  <ul className="border-b border-border py-2">
                    {productLinks.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          onClick={close}
                          className="flex min-h-11 items-center rounded-lg px-4 text-base text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
              <li>
                <Link
                  href={landingNavItems.pricing.href}
                  onClick={close}
                  className={rowClass}
                >
                  {landingNavItems.pricing.label}
                </Link>
              </li>
              <li>
                <Link
                  href={landingNavItems.contact.href}
                  onClick={close}
                  className={rowClass}
                >
                  {landingNavItems.contact.label}
                </Link>
              </li>
            </ul>
            <div className="flex items-center justify-between py-5 text-sm text-muted-foreground">
              Theme
              <ThemeToggleButtons />
            </div>
          </nav>

          <div className="flex shrink-0 flex-col gap-2.5 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-foreground text-background hover:bg-foreground/90"
            >
              <Link
                href={signedIn ? "/dashboard" : "/auth/signup"}
                onClick={close}
              >
                {signedIn ? "Dashboard" : "Get started"}
              </Link>
            </Button>
            {signedIn ? null : (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full"
              >
                <Link href="/auth/login" onClick={close}>
                  Log in
                </Link>
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
