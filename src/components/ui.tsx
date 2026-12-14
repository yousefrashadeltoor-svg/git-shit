"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, AlertTriangle, Info, Loader2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { asset } from "@/lib/asset";

/* --------------------------------- brand --------------------------------- */

export function Logo({ size = 32, withWord = false }: { size?: number; withWord?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="1.5" y="1.5" width="45" height="45" rx="11" fill="#14120F" />
        <path d="M1.5 33.5 33.5 1.5H46a2 2 0 0 1 2 2v10L14.5 46.5H3a1.5 1.5 0 0 1-1.5-1.5V33.5Z" fill="#FF4A1C" opacity="0.92" />
        <path
          d="M16 33V15m0 0h8.5a5.5 5.5 0 0 1 0 11H16m12 0 6 7"
          stroke="#FFF"
          strokeWidth="3.2"
          strokeLinecap="square"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="16" cy="15" r="3.4" fill="#FFF" />
        <circle cx="34" cy="33" r="3.4" fill="#FFF" />
      </svg>
      {withWord && (
        <span className="display text-[20px] leading-none">
          Git<span className="text-hazard">Shit</span>
        </span>
      )}
    </span>
  );
}

/* --------------------------------- buttons --------------------------------- */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger" | "dark";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

export function Button({ variant = "outline", size = "md", loading, className, children, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-[1px]",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-[14px]",
        size === "lg" && "h-12 px-6 text-[15px]",
        variant === "primary" && "bg-hazard-2 text-white shadow-[0_6px_18px_-8px_rgba(255,74,28,0.9)] hover:bg-[#b72e0c]",
        variant === "outline" && "border border-line-2 bg-card text-ink hover:border-ink hover:bg-paper-2",
        variant === "ghost" && "text-ink-2 hover:bg-paper-2 hover:text-ink",
        variant === "danger" && "border border-hazard/40 text-hazard hover:bg-hazard hover:text-white",
        variant === "dark" && "bg-ink text-paper hover:bg-graphite-3",
        className
      )}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={clsx("rounded-[14px] border border-line bg-card", className)}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "hazard" | "tech" | "mint" | "muted";
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "label inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5",
        tone === "neutral" && "bg-paper-2 text-ink-2",
        tone === "hazard" && "bg-hazard-2 text-white",
        tone === "tech" && "bg-tech text-white",
        tone === "mint" && "bg-mint text-white",
        tone === "muted" && "border border-line text-muted",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("block", className)}>
      <span className="label mb-2 block text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] leading-relaxed text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-[10px] border border-line-2 bg-card px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted/70 transition-colors focus:border-hazard focus:outline-none";

export function Modal({
  open,
  onClose,
  title,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            initial={{ y: 18, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 10, scale: 0.99, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className={clsx("relative w-full overflow-hidden rounded-[16px] border border-line bg-card shadow-2xl", width)}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h3 className="display text-[19px]">{title}</h3>
              <button onClick={onClose} className="rounded-lg p-1.5 text-muted transition-colors hover:bg-paper-2 hover:text-ink">
                <X size={18} />
              </button>
            </div>
            <div className="px-5 py-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted">
      <Loader2 className="animate-spin text-hazard" size={26} />
      {label && <span className="label">{label}</span>}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
  image = true,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  image?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-card">
      {image && (
        <div
          className="h-28 w-full bg-cover bg-center opacity-70"
          style={{ backgroundImage: `url(${asset("images/texture.jpg")})` }}
          aria-hidden="true"
        />
      )}
      <div className="px-6 py-8 text-center">
        <h3 className="display text-[22px]">{title}</h3>
        {hint && <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-muted">{hint}</p>}
        {action && <div className="mt-5 flex justify-center gap-2">{action}</div>}
      </div>
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { key: string; label: string; count?: number }[];
  active: string;
  onChange: (k: string) => void;
  className?: string;
}) {
  return (
    <div className={clsx("flex items-center gap-1 overflow-x-auto border-b border-line thin-scroll", className)}>
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={clsx(
            "relative whitespace-nowrap px-3.5 py-3 text-[13.5px] font-medium transition-colors",
            active === t.key ? "text-ink" : "text-muted hover:text-ink"
          )}
        >
          {t.label}
          {typeof t.count === "number" && (
            <span className="tabular ms-2 rounded-full bg-paper-2 px-1.5 py-0.5 text-[11px] text-muted">{t.count}</span>
          )}
          {active === t.key && (
            <motion.span layoutId="tab-underline" className="absolute inset-x-2 -bottom-px h-[2px] bg-hazard" />
          )}
        </button>
      ))}
    </div>
  );
}

export function Toaster() {
  const toasts = useApp((s) => s.toasts);
  const dismiss = useApp((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed bottom-24 end-5 z-[200] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="pointer-events-auto flex items-start gap-3 rounded-[12px] border border-line bg-card px-4 py-3 shadow-[0_18px_40px_-18px_rgba(20,18,15,0.45)]"
          >
            <span
              className={clsx(
                "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full",
                t.kind === "ok" && "bg-mint text-white",
                t.kind === "err" && "bg-hazard text-white",
                t.kind === "info" && "bg-tech text-white"
              )}
            >
              {t.kind === "ok" ? <Check size={12} /> : t.kind === "err" ? <AlertTriangle size={12} /> : <Info size={12} />}
            </span>
            <p className="flex-1 text-[13px] leading-relaxed text-ink">{t.text}</p>
            <button onClick={() => dismiss(t.id)} className="text-muted transition-colors hover:text-ink">
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="tabular rounded-[5px] border border-line-2 bg-paper-2 px-1.5 py-0.5 text-[11px] text-muted">{children}</kbd>
  );
}

export function Stat({ value, label, href }: { value: React.ReactNode; label: string; href?: string }) {
  const inner = (
    <div className="flex items-baseline gap-2">
      <span className="tabular text-[22px] font-semibold leading-none text-ink">{value}</span>
      <span className="label text-muted">{label}</span>
    </div>
  );
  return href ? (
    <Link href={href} className="transition-colors hover:text-hazard">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function Divider({ label }: { label?: string }) {
  return (
    <div className="my-6 flex items-center gap-3">
      <span className="h-px flex-1 bg-line" />
      {label && <span className="label text-muted">{label}</span>}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
