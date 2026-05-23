import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "accent"
    | "destructive"
    | "muted";
  className?: string;
}

const variantClasses = {
  default: "bg-muted text-muted-foreground border-border",
  primary: "bg-primary text-primary-foreground border-border",
  secondary: "bg-secondary text-secondary-foreground border-border",
  accent: "bg-accent text-accent-foreground border-border",
  destructive: "bg-destructive text-destructive-foreground border-border",
  muted: "bg-muted text-muted-foreground border-border",
};

export function Badge({
  children,
  variant = "default",
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-1.5 py-0.5 text-[11px] font-medium uppercase",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
