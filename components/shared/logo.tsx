import Link from "next/link";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { siteConfig } from "@/config/site";

export function Logo({ href = "/", compact = false, className }: { href?: string; compact?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 font-display font-bold text-foreground", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
        <FileText className="size-5" />
      </span>
      {!compact && <span className="text-lg tracking-tight">{siteConfig.name}</span>}
    </Link>
  );
}
