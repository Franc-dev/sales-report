import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "h-10 w-full px-3 text-sm bg-background text-foreground border border-border",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
          "disabled:bg-muted disabled:cursor-not-allowed",
          "placeholder:text-muted-foreground",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
