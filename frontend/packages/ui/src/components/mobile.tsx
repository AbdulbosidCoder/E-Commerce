"use client";

/** iPhone uchun moslangan umumiy qismlar: kamida 44px tugmalar, pastki menyu, xavfsiz chekkalar. */
import { formatMoney, type Locale, LOCALES } from "@sanad/i18n";
import {
  type ElementType,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
  useRef,
  useState,
} from "react";

import { cn } from "../cn";
import { errorText, localeStore, useT } from "../hooks";
import { Button } from "./Button";
import { ErrorNotice } from "./ErrorNotice";

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const ICONS = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  cart: "M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01",
  orders: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  products: "M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8",
  categories: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  back: "M15 5l-7 7 7 7",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
  next: "M9 5l7 7-7 7",
  check: "M5 12l5 5 9-10",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeOff: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM4 4l16 16",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",
} as const;

export function Icon({ name, size = 24 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

export interface Tab {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  active: boolean;
  badge?: number;
}

/** Pastki menyu. `Link` ilovadan beriladi (Next.js yoki keyin boshqa router). */
export function TabBar({ tabs, Link, label }: { tabs: Tab[]; Link: ElementType; label: string }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex h-14 max-w-3xl">
        {tabs.map((tab) => (
          <li key={tab.href} className="flex-1">
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "flex h-full touch-manipulation flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                tab.active ? "text-primary" : "text-ink-muted",
                FOCUS,
              )}
            >
              <span className="relative">
                <Icon name={tab.icon} />
                {!!tab.badge && (
                  <span className="absolute -right-2.5 -top-1 min-w-[18px] rounded-pill bg-danger-fg px-1 text-center text-[11px] font-bold leading-[18px] text-surface">
                    {tab.badge > 99 ? "99+" : tab.badge}
                  </span>
                )}
              </span>
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Yuqori sarlavha: aylantirganda ham ko'rinib turadi. */
export function PageHeader({
  title,
  onBack,
  left,
  right,
}: {
  title: ReactNode;
  onBack?: () => void;
  left?: ReactNode;
  right?: ReactNode;
}) {
  const { t } = useT();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={t("common.back")}
            className={cn("-ml-3 flex h-11 w-11 items-center justify-center rounded-md text-primary", FOCUS)}
          >
            <Icon name="back" />
          </button>
        )}
        {left}
        <h1 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{title}</h1>
        {right}
      </div>
    </header>
  );
}

/** Sahifa tanasi. `bar` - pastda yopishgan asosiy tugma uchun joy. */
export function Screen({ children, bar }: { children: ReactNode; bar?: ReactNode }) {
  return (
    <>
      <main
        className={cn(
          "mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-4",
          bar ? "pb-[calc(9.5rem+env(safe-area-inset-bottom))]" : "pb-[calc(5rem+env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </main>
      {bar && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">{bar}</div>
        </div>
      )}
    </>
  );
}

// 16px dan kichik shriftda iPhone maydonni bosganda ekranni kattalashtirib yuboradi.
export const CONTROL = cn(
  "w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-ink-muted",
  "disabled:opacity-60",
  FOCUS,
);

export function Labelled({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-muted">
        {label}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : undefined })}
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger-fg">
          {error}
        </p>
      )}
    </div>
  );
}

type WithLabel = { label: string; error?: string };

export function Input({ label, error, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & WithLabel) {
  return (
    <Labelled label={label} error={error}>
      {(a11y) => <input className={cn(CONTROL, "h-12", className)} {...rest} {...a11y} />}
    </Labelled>
  );
}

export function Textarea({ label, error, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & WithLabel) {
  return (
    <Labelled label={label} error={error}>
      {(a11y) => <textarea rows={3} className={cn(CONTROL, "py-3", className)} {...rest} {...a11y} />}
    </Labelled>
  );
}

export function Select({ label, error, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & WithLabel) {
  return (
    <Labelled label={label} error={error}>
      {(a11y) => <select className={cn(CONTROL, "h-12", className)} {...rest} {...a11y} />}
    </Labelled>
  );
}

/** Faqat butun son; iPhone'da raqamli klaviatura ochiladi. */
export function NumberInput({
  value,
  onChange,
  ...rest
}: WithLabel & { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <Input
      {...rest}
      inputMode="numeric"
      autoComplete="off"
      value={value.replace(/\B(?=(\d{3})+$)/g, " ")}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12))}
    />
  );
}

export function SearchInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="flex h-12 items-center gap-3 rounded-lg border border-line bg-surface px-4 text-ink-muted focus-within:border-focus">
      <Icon name="search" size={20} />
      <input
        type="search"
        enterKeyHint="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted"
      />
    </div>
  );
}

/** Yonga suriladigan tanlov tugmalari (filtr, o'lcham, rang). */
export function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
  wrap,
}: {
  label: string;
  options: { value: T; label: string; disabled?: boolean }[];
  value: T | undefined;
  onChange: (value: T) => void;
  wrap?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex gap-2", wrap ? "flex-wrap" : "no-scrollbar -mx-4 overflow-x-auto px-4 py-0.5")}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-11 min-w-[44px] shrink-0 touch-manipulation rounded-md border px-4 text-sm font-semibold",
            "disabled:text-ink-muted disabled:line-through disabled:opacity-60",
            option.value === value ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface text-ink",
            FOCUS,
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  const { t } = useT();
  const button = cn("flex h-11 w-11 items-center justify-center text-primary disabled:text-line-strong", FOCUS);
  return (
    <div className="inline-flex items-center rounded-md border border-line bg-surface">
      <button type="button" className={button} aria-label={t("common.less")} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Icon name="minus" size={18} />
      </button>
      <span aria-live="polite" className="min-w-[28px] text-center font-semibold tabular-nums">
        {value}
      </span>
      <button type="button" className={button} aria-label={t("common.more")} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

/** Rasm yo'q yoki ochilmasa, bo'sh joy o'rniga belgi ko'rsatadi. */
export function Photo({
  src,
  alt,
  className,
  eager,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [broken, setBroken] = useState<string>();
  if (!src || broken === src) {
    return (
      <span className={cn("flex items-center justify-center bg-surface-2 text-ink-muted", className)}>
        <Icon name="image" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- rasm serverda allaqachon kichraytirilgan
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setBroken(src)}
      className={cn("bg-surface-2 object-cover", className)}
    />
  );
}

export function Price({ amount, old, large }: { amount: number; old?: number | null; large?: boolean }) {
  const { locale } = useT();
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span className={cn("font-bold tabular-nums", large ? "text-2xl" : "text-base")}>{formatMoney(locale, amount)}</span>
      {!!old && <s className="text-sm tabular-nums text-ink-muted">{formatMoney(locale, old)}</s>}
    </span>
  );
}

export function Loading() {
  const { t } = useT();
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{t("common.loading")}</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="max-w-xs text-ink-muted">{text}</p>
      {children}
    </div>
  );
}

export function InlineError({ error }: { error: unknown }) {
  const { locale } = useT();
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm text-danger-fg">
      {typeof error === "string" ? error : errorText(locale, error)}
    </p>
  );
}

/** Sahifa ma'lumoti kelmadi: nima bo'lgani va qayta urinish tugmasi. */
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { locale, t } = useT();
  const details = error as { status?: number; code?: string; module?: string; requestId?: string };
  if (details.status === 404) return <Empty text={t("error.notFound")} />;
  return <ErrorNotice locale={locale} error={details} onRetry={onRetry} />;
}

export function MoreButton({ list }: { list: { hasMore: boolean; busy: boolean; loadMore: () => void } }) {
  const { t } = useT();
  if (!list.hasMore) return null;
  return (
    <Button variant="soft" onClick={list.loadMore} disabled={list.busy}>
      {list.busy ? t("common.loading") : t("common.showMore")}
    </Button>
  );
}

/** Xavfli amal: birinchi bosish so'raydi, ikkinchisi bajaradi. */
export function ConfirmButton({
  children,
  onConfirm,
  disabled,
  className,
}: {
  children: ReactNode;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const { t } = useT();
  const [asking, setAsking] = useState(false);
  return (
    <Button
      variant="danger"
      className={className}
      disabled={disabled}
      onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) onConfirm();
        setAsking(!asking);
      }}
    >
      {asking ? t("common.confirm") : children}
    </Button>
  );
}

/** Menyu qatorlari: har biri alohida sahifaga olib boradi. */
export function MenuList({ items, Link }: { items: { href: string; label: string }[]; Link: ElementType }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className={cn("flex min-h-[52px] items-center justify-between gap-3 px-4 font-medium", FOCUS, "outline-offset-[-2px]")}
          >
            {item.label}
            <span className="text-ink-muted">
              <Icon name="next" size={20} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Chapdan chiqadigan menyu. `dialog` Esc tugmasi va fokusni o'zi boshqaradi. */
export function Drawer({ children }: { children: ReactNode }) {
  const { t } = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const button = cn("flex h-11 w-11 items-center justify-center rounded-md", FOCUS);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("menu.open")}
        onClick={() => dialog.current?.showModal()}
        className={cn(button, "-ml-2.5 text-primary")}
      >
        <Icon name="menu" />
      </button>
      <dialog
        ref={dialog}
        aria-label={t("menu.title")}
        // Menyu tashqarisi bosilsa yopiladi.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-0 h-[100dvh] max-h-none w-[316px] max-w-[85vw] bg-bg p-0 text-ink backdrop:bg-black/50"
      >
        <div className="flex min-h-full flex-col gap-6 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
          <div className="flex h-14 items-center justify-between">
            <h2 className="font-display text-lg font-bold">{t("menu.title")}</h2>
            <button
              type="button"
              aria-label={t("common.close")}
              onClick={() => dialog.current?.close()}
              className={cn(button, "-mr-2.5")}
            >
              <Icon name="close" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

const LANGUAGE_NAMES: Record<Locale, string> = { uz: "O‘zbekcha", ru: "Русский", en: "English" };

export function LanguagePicker() {
  const { locale, t } = useT();
  return (
    <Chips
      wrap
      label={t("common.language")}
      value={locale}
      options={LOCALES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
      onChange={localeStore.set}
    />
  );
}

/** Tor joy uchun: tillar ustma-ust, tanlangani belgilangan. */
export function LanguageList() {
  const { locale, t } = useT();
  return (
    <div role="group" aria-label={t("common.language")} className="flex flex-col gap-2">
      <p className="text-sm font-medium text-ink-muted">{t("common.language")}</p>
      {LOCALES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === locale}
          onClick={() => localeStore.set(value)}
          className={cn(
            "flex h-12 items-center justify-between rounded-md border bg-surface px-4 text-[15px] font-semibold",
            value === locale ? "border-primary text-primary" : "border-line",
            FOCUS,
          )}
        >
          {LANGUAGE_NAMES[value]}
          {value === locale && <Icon name="check" size={20} />}
        </button>
      ))}
    </div>
  );
}
