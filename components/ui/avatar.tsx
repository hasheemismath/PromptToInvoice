import { cn } from "@/lib/utils/cn";
import { initials } from "@/lib/utils/format";

const sizes = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-12 text-base" } as const;

interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-accent font-semibold text-white",
        sizes[size],
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- external avatar URL from the auth provider
        <img src={src} alt={name ?? "User avatar"} className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
