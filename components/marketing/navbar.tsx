"use client";

import { useState } from "react";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils/cn";

function AuthActions({ onNavigate, stacked = false }: { onNavigate?: () => void; stacked?: boolean }) {
  return (
    <div className={cn("flex gap-2", stacked && "flex-col")}>
      <Show
        when="signed-in"
        fallback={
          <>
            <LinkButton href="/login" variant="ghost" onClick={onNavigate} fullWidth={stacked}>
              Sign in
            </LinkButton>
            <LinkButton href="/signup" variant="gradient" onClick={onNavigate} fullWidth={stacked}>
              Get started
            </LinkButton>
          </>
        }
      >
        <LinkButton href="/app/dashboard" variant="gradient" onClick={onNavigate} fullWidth={stacked}>
          Go to dashboard
        </LinkButton>
      </Show>
    </div>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-surface/80 backdrop-blur-lg">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        <div className="hidden items-center gap-8 md:flex">
          {siteConfig.marketingNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:block">
          <AuthActions />
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-border bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {siteConfig.marketingNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 border-t border-border pt-4">
            <AuthActions onNavigate={close} stacked />
          </div>
        </div>
      )}
    </header>
  );
}
