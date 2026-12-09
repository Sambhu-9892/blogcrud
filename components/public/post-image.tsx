import Image from "next/image";
import { cn } from "@/lib/utils";

type PostImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fallbackLabel?: string;
};

export function PostImage({
  src,
  alt,
  className,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
  fallbackLabel = "Folio",
}: PostImageProps) {
  const isRemote = Boolean(src && /^https?:\/\//i.test(src));

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={isRemote}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-end justify-between bg-[radial-gradient(circle_at_25%_20%,color-mix(in_oklch,var(--primary)_28%,var(--muted)),transparent_55%),linear-gradient(135deg,var(--secondary),var(--muted))] p-5"
          aria-hidden="true"
        >
          <span className="font-editorial text-2xl font-semibold tracking-tight text-foreground/55">
            {fallbackLabel}
          </span>
          <span className="mb-1 h-2 w-10 rounded-full bg-primary/50" />
        </div>
      )}
    </div>
  );
}
