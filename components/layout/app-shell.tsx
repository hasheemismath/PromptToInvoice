"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { ChevronsLeft, ChevronsRight, Menu, Plus, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { appNav, type NavItem } from "@/config/site";
import { useBilling } from "@/lib/hooks/use-billing";
import { usePersistentFlag } from "@/lib/hooks/use-local-storage";
import { cn } from "@/lib/utils/cn";

function isActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.href) return true;
  if (item.href === "/app/invoices/new") return false;
  return (item.match ?? []).some((prefix) => pathname.startsWith(prefix) && !pathname.startsWith("/app/invoices/new"));
}

function NavLinks({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {appNav.map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              collapsed && "justify-center px-0",
              active
                ? "bg-gradient-to-r from-primary to-accent text-white shadow-sm"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            )}
          >
            <Icon className="size-5 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = usePersistentFlag("sidebar_collapsed");
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useUser();
  const { data: billing } = useBilling();
  const firstName = user?.firstName || user?.fullName?.split(" ")[0];

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex",
          collapsed ? "w-20" : "w-64"
        )}
      >
        <div className={cn("flex h-16 items-center border-b border-border px-4", collapsed && "justify-center")}>
          <Logo href="/app/dashboard" compact={collapsed} />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavLinks collapsed={collapsed} />
        </div>
        <div className="border-t border-border p-3">
          <Button
            variant="ghost"
            fullWidth
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(collapsed ? "justify-center px-0" : "justify-start")}
            leftIcon={collapsed ? <ChevronsRight /> : <ChevronsLeft />}
          >
            {!collapsed && "Collapse"}
          </Button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 animate-fade-in bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-slide-up flex-col bg-surface shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Logo href="/app/dashboard" />
              <Button variant="ghost" size="icon" aria-label="Close menu" onClick={() => setMobileOpen(false)}>
                <X />
              </Button>
            </div>
            <div className="p-3">
              <NavLinks collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-20" : "lg:pl-64")}>
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-lg sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {firstName ? (
              <>
                Welcome back, <span className="font-semibold text-foreground">{firstName}</span>
              </>
            ) : (
              "Welcome back"
            )}
          </p>
          <LinkButton href="/app/invoices/new" variant="gradient" size="sm">
            <Plus className="size-4" />
            <span className="hidden xs:inline">Create invoice</span>
            <span className="xs:hidden">Create</span>
          </LinkButton>
          {billing && (
            <Link href="/app/billing" className="hidden sm:inline-flex" title="Plan and billing">
              <Badge tone={billing.plan === "pro" ? "primary" : "neutral"}>
                {billing.plan === "pro" ? "Pro" : "Free plan"}
              </Badge>
            </Link>
          )}
          <UserButton />
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
