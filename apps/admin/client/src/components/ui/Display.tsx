import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { tv, type VariantProps } from "tailwind-variants";
import { twMerge } from "tailwind-merge";

/** ページ上部のタイトル・説明・主操作 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1 text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

/** 罫線で区切った面 */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={twMerge("rounded-card border border-border bg-surface", className)}>{children}</section>;
}

/** 読み込み中の仮の形 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={twMerge("animate-pulse rounded-control bg-surface-muted", className)} />;
}

/** 表の読み込み中表示(行数ぶんの仮の行) */
export function TableSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Card className="p-4">
      <span className="sr-only">読み込み中</span>
      <div className="flex flex-col gap-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-6" />
        ))}
      </div>
    </Card>
  );
}

/** データが 1 件もないときの案内 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-surface-muted">
        <Icon aria-hidden className="size-5 text-fg-muted" />
      </div>
      <p className="font-medium text-fg">{title}</p>
      {description && <p className="mt-1 max-w-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** 読み込みに失敗したときの表示 */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: ReactNode }) {
  return (
    <Card className="border-danger/40 bg-danger-soft p-4">
      <p role="alert" className="font-medium text-danger">
        読み込みに失敗しました
      </p>
      <p className="mt-1 break-words text-[13px] text-fg-muted">{message}</p>
      {onRetry && <div className="mt-3">{onRetry}</div>}
    </Card>
  );
}

const badgeStyles = tv({
  base: "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-surface-muted text-fg-muted",
      accent: "bg-accent-soft text-accent",
      success: "bg-success-soft text-success",
      danger: "bg-danger-soft text-danger",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ tone, children }: VariantProps<typeof badgeStyles> & { children: ReactNode }) {
  return <span className={badgeStyles({ tone })}>{children}</span>;
}

/** 画像があれば画像、なければ名前の頭文字を表示する */
export function Avatar({ src, name, size = "md" }: { src?: string | null; name?: string | null; size?: "sm" | "md" | "lg" }) {
  const sizeClass = { sm: "size-6 text-[11px]", md: "size-8 text-xs", lg: "size-12 text-base" }[size];
  if (src) {
    return <img src={src} alt="" loading="lazy" className={twMerge("shrink-0 rounded-full object-cover", sizeClass)} />;
  }
  return (
    <span
      aria-hidden
      className={twMerge(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-surface-muted font-medium text-fg-muted",
        sizeClass,
      )}
    >
      {name?.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
