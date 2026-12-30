import Image from "next/image";
import { cn } from "@/lib/utils";

const FULL_LOGO_LIGHT = "/assets/brand/taxedco-logo.png";
const FULL_LOGO_DARK = "/assets/brand/taxedco-logo-dark.png";
const MARK_LOGO = "/assets/brand/taxedco-mark.png";

const FULL_LOGO_WIDTH = 964;
const FULL_LOGO_HEIGHT = 320;
const MARK_LOGO_SIZE = 256;

type BrandLogoProps = {
  variant?: "full" | "mark";
  surface?: "auto" | "light" | "dark";
  preload?: boolean;
  alt?: string;
  className?: string;
};

export function BrandLogo({
  variant = "full",
  surface = "auto",
  preload,
  alt = "",
  className,
}: BrandLogoProps) {
  if (variant === "mark") {
    return (
      <Image
        src={MARK_LOGO}
        alt={alt}
        width={MARK_LOGO_SIZE}
        height={MARK_LOGO_SIZE}
        preload={preload}
        className={cn("w-auto object-contain", className)}
      />
    );
  }

  if (surface === "light") {
    return (
      <Image
        src={FULL_LOGO_LIGHT}
        alt={alt}
        width={FULL_LOGO_WIDTH}
        height={FULL_LOGO_HEIGHT}
        preload={preload}
        className={cn("w-auto object-contain", className)}
      />
    );
  }

  if (surface === "dark") {
    return (
      <Image
        src={FULL_LOGO_DARK}
        alt={alt}
        width={FULL_LOGO_WIDTH}
        height={FULL_LOGO_HEIGHT}
        preload={preload}
        className={cn("w-auto object-contain", className)}
      />
    );
  }

  // Dual CSS-toggled theme images per Next.js 16 Image docs:
  // omit preload and loading="eager" so only the visible variant loads.
  const fetchPriority = preload ? "high" : undefined;

  return (
    <span className="inline-flex items-center">
      <Image
        src={FULL_LOGO_LIGHT}
        alt={alt}
        width={FULL_LOGO_WIDTH}
        height={FULL_LOGO_HEIGHT}
        fetchPriority={fetchPriority}
        className={cn("w-auto object-contain dark:hidden", className)}
      />
      <Image
        src={FULL_LOGO_DARK}
        alt={alt}
        width={FULL_LOGO_WIDTH}
        height={FULL_LOGO_HEIGHT}
        fetchPriority={fetchPriority}
        className={cn("hidden w-auto object-contain dark:block", className)}
      />
    </span>
  );
}
