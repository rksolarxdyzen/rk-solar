import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  imageClassName,
  variant = "full",
}: {
  className?: string;
  /** Height / max-width utilities for the logo image. */
  imageClassName?: string;
  variant?: "full" | "mark" | "horizontal";
}) {
  const src =
    variant === "mark"
      ? BRAND.logo.mark
      : variant === "horizontal"
        ? BRAND.logo.horizontal
        : BRAND.logo.primary;

  if (src) {
    return (
      <div className={cn("flex min-w-0 items-center", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={BRAND.name}
          className={cn(
            "h-auto w-auto max-w-full object-contain object-left",
            variant === "mark"
              ? "h-9 w-9 sm:h-10 sm:w-10"
              : variant === "horizontal"
                ? "h-9 sm:h-10"
                : "h-10 sm:h-12",
            imageClassName
          )}
        />
      </div>
    );
  }

  return (
    <div className={cn("flex min-w-0 items-center", className)}>
      <span
        className={cn(
          "font-display font-semibold tracking-tight text-[#3158a6]",
          variant === "mark" ? "text-base sm:text-lg" : "text-xl sm:text-2xl",
          imageClassName
        )}
        aria-label={BRAND.name}
      >
        {variant === "mark" ? "RK" : BRAND.name}
      </span>
    </div>
  );
}
