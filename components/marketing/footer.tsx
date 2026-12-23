import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <Logo />
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} {siteConfig.name}
          {siteConfig.credit && <> · Developed by {siteConfig.credit}</>}
        </p>
        {siteConfig.footerLinks.length > 0 && (
          <nav className="flex gap-6">
            {siteConfig.footerLinks.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm text-muted-foreground hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
}
