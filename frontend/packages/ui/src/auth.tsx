"use client";

/** Kirish: ikkala panel uchun umumiy. Telefon raqam + parol, yangi odamdan ism va familiya so'raladi. */
import { type FormEvent, type InputHTMLAttributes, type ReactNode, useEffect, useState, useSyncExternalStore } from "react";

import { cn } from "./cn";
import { Button } from "./components/Button";
import { Card } from "./components/Card";
import { Logo } from "./components/Logo";
import {
  ConfirmButton,
  CONTROL,
  Icon,
  InlineError,
  Input,
  Labelled,
  LanguagePicker,
  LoadError,
} from "./components/mobile";
import { useT, useThemeName } from "./hooks";
import { themes } from "./tokens";

export interface AuthUser {
  id: number;
  phone: string;
  first_name: string;
  last_name: string;
  is_seller: boolean;
}

interface Credentials {
  phone: string;
  password: string;
  init_data: string;
}

export interface AuthApi {
  me: () => Promise<AuthUser>;
  login: (body: Credentials) => Promise<AuthUser>;
  register: (body: Credentials & { first_name: string; last_name: string }) => Promise<AuthUser>;
  telegram: (initData: string) => Promise<AuthUser>;
  logout: (initData: string) => Promise<unknown>;
}

const MIN_PASSWORD = 8;
const problem = (error: unknown) => error as { status?: number; code?: string };

// ---------- Kim kirgan: `undefined` - hali bilmaymiz, `null` - hech kim

let current: AuthUser | null | undefined;
const listeners = new Set<() => void>();

export function setUser(next: AuthUser | null | undefined): void {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUser(): AuthUser | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined,
  );
}

/** Server 401 qaytardi: kim ekanini qayta aniqlaymiz (Telegram ichida parolsiz tiklanadi). */
export const sessionLost = () => setUser(undefined);

/** Telegram Mini App ochganda manzilga qo'shib beradigan imzolangan ma'lumot. Oddiy brauzerda bo'sh. */
export function telegramInitData(): string {
  const KEY = "sanad-telegram";
  const given = new URLSearchParams(window.location.hash.slice(1)).get("tgWebAppData");
  try {
    if (given) sessionStorage.setItem(KEY, given);
    return given ?? sessionStorage.getItem(KEY) ?? "";
  } catch {
    return given ?? "";
  }
}

async function findUser(api: AuthApi): Promise<AuthUser | null> {
  // Ichki sahifaga o'tilsa manzildagi belgi yo'qoladi, shuning uchun darhol olib qo'yiladi.
  const initData = telegramInitData();
  try {
    return await api.me();
  } catch (error) {
    if (problem(error).status !== 401) throw error;
  }
  if (!initData) return null;
  try {
    return await api.telegram(initData);
  } catch (error) {
    if (problem(error).status === 0) throw error;
    return null;
  }
}

/** Kirmagan odamga ilova o'rniga kirish sahifasini ko'rsatadi. */
export function AuthGate({ api, seller, children }: { api: AuthApi; seller?: boolean; children: ReactNode }) {
  const { t } = useT();
  const user = useUser();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    if (user !== undefined || error) return;
    let live = true;
    findUser(api).then(
      (found) => live && setUser(found),
      (reason: unknown) => live && setError(reason),
    );
    return () => {
      live = false;
    };
  }, [api, user, error]);

  // Tanlangan mavzu telefonnikidan farq qilsa ham, iPhone tepa chizig'i sahifa rangida bo'ladi.
  const theme = useThemeName();
  useEffect(() => {
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute("content", themes[theme].bg);
    });
  }, [theme]);

  if (user) return seller && !user.is_seller ? <NoAccess api={api} user={user} /> : children;
  if (user === null) return <LoginScreen api={api} seller={seller} />;
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center p-4">
      {error ? (
        <LoadError error={error} onRetry={() => setError(undefined)} />
      ) : (
        <div role="status">
          <Logo />
          <span className="sr-only">{t("common.loading")}</span>
        </div>
      )}
    </main>
  );
}

// ---------- Maydonlar

/** Faqat 9 ta raqam qaytaradi. Parol saqlovchi dastur to'liq "+998..." yozsa ham tushunadi. */
export function phoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const full = raw.trim().startsWith("+998") || (digits.length >= 12 && digits.startsWith("998"));
  return (full ? digits.slice(3) : digits).slice(0, 9);
}

/** "+998901234567" yoki "901234567" -> "90 123 45 67" */
export function formatPhone(phone: string): string {
  const d = phoneDigits(phone);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7)].filter(Boolean).join(" ");
}

function PhoneInput({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (digits: string) => void;
  error?: string;
}) {
  const { t } = useT();
  return (
    <Labelled label={t("checkout.phone")} error={error}>
      {(a11y) => (
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-medium">
            +998
          </span>
          <input
            type="tel"
            name="phone"
            autoComplete="username"
            placeholder="90 123 45 67"
            value={formatPhone(value)}
            onChange={(e) => onChange(phoneDigits(e.target.value))}
            className={cn(CONTROL, "h-12 pl-[60px] tabular-nums")}
            {...a11y}
          />
        </div>
      )}
    </Labelled>
  );
}

function PasswordInput({
  label,
  error,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const { t } = useT();
  const [visible, setVisible] = useState(false);
  return (
    <Labelled label={label} error={error}>
      {(a11y) => (
        <div className="relative">
          <input
            {...rest}
            type={visible ? "text" : "password"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={128}
            className={cn(CONTROL, "h-12 pr-[52px]")}
            {...a11y}
          />
          <button
            type="button"
            aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-md text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Icon name={visible ? "eyeOff" : "eye"} size={20} />
          </button>
        </div>
      )}
    </Labelled>
  );
}

// ---------- Kirish sahifasi

export function LoginScreen({ api, seller }: { api: AuthApi; seller?: boolean }) {
  const { t } = useT();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const errors = isNew
    ? {
        firstName: firstName.trim() ? undefined : t("form.required"),
        lastName: lastName.trim() ? undefined : t("form.required"),
        repeat: repeat === password ? undefined : t(repeat ? "auth.passwordMismatch" : "form.required"),
      }
    : {
        phone: phone.length === 9 ? undefined : t("auth.phoneError"),
        password: password.length >= MIN_PASSWORD ? undefined : t("auth.passwordShort"),
      };
  const shown: Partial<Record<"phone" | "password" | "firstName" | "lastName" | "repeat", string>> = checked ? errors : {};

  function show(step: "login" | "name", reason?: unknown) {
    setIsNew(step === "name");
    setRepeat("");
    setChecked(false);
    setError(reason);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (busy || Object.values(errors).some(Boolean)) return;
    setBusy(true);
    setError(undefined);
    const body = { phone: `+998${phone}`, password, init_data: telegramInitData() };
    try {
      setUser(
        isNew
          ? await api.register({ ...body, first_name: firstName.trim(), last_name: lastName.trim() })
          : await api.login(body),
      );
    } catch (reason) {
      const code = problem(reason).code?.split(".").pop();
      if (code === "NEW_USER") show(seller ? "login" : "name", seller ? t("auth.sellerNotFound") : undefined);
      else if (code === "PHONE_TAKEN" || code === "WEAK_PASSWORD") show("login", reason);
      else setError(reason);
      setBusy(false);
    }
  }

  const form = (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {isNew ? (
        <>
          <Input
            // Ikkinchi qadam ochilganda yozishni darhol boshlash mumkin.
            autoFocus
            label={t("auth.firstName")}
            name="first_name"
            autoComplete="given-name"
            maxLength={60}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            error={shown.firstName}
          />
          <Input
            label={t("auth.lastName")}
            name="last_name"
            autoComplete="family-name"
            maxLength={60}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            error={shown.lastName}
          />
          <PasswordInput
            label={t("auth.passwordRepeat")}
            name="password_repeat"
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            error={shown.repeat}
          />
        </>
      ) : (
        <>
          <PhoneInput value={phone} onChange={setPhone} error={shown.phone} />
          <PasswordInput
            label={t("auth.password")}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={shown.password}
          />
          {!seller && <p className="text-sm text-ink-muted">{t("auth.passwordHint")}</p>}
        </>
      )}
      <InlineError error={error} />
      <Button type="submit" disabled={busy}>
        {busy ? t("common.loading") : t(isNew ? "auth.register" : "auth.signIn")}
      </Button>
      {isNew && (
        <Button variant="soft" disabled={busy} onClick={() => show("login")}>
          {t("common.back")}
        </Button>
      )}
    </form>
  );

  if (seller) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-6 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-primary-fg">
            <Icon name="products" size={32} />
          </span>
          <h1 className="font-display text-2xl font-extrabold">{t("seller.title")}</h1>
          <p className="text-ink-muted">{t("auth.sellerHint")}</p>
        </div>
        <Card>{form}</Card>
        <div className="flex justify-center">
          <LanguagePicker />
        </div>
      </main>
    );
  }
  return (
    <main className="flex min-h-[100dvh] flex-col bg-hero text-hero-fg">
      <div className="mx-auto w-full max-w-md px-6 pb-8 pt-[calc(2.5rem+env(safe-area-inset-top))]">
        <p className="flex items-center gap-2.5 font-display text-xl font-extrabold">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-hero-accent text-hero">
            S
          </span>
          {t("brand.name")}
        </p>
        <h1 className="mt-8 font-display text-[28px] font-extrabold leading-tight">
          {t(isNew ? "auth.newTitle" : "auth.welcome")}
        </h1>
        <p className="mt-2">
          {isNew ? t("auth.newHint", { phone: `+998 ${formatPhone(phone)}` }) : t("auth.welcomeHint")}
        </p>
      </div>
      <div className="flex-1 rounded-t-[28px] bg-bg text-ink">
        <div className="mx-auto flex max-w-md flex-col gap-8 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-7">
          {form}
          <LanguagePicker />
        </div>
      </div>
    </main>
  );
}

// ---------- Kirgan odam

/** Ism, familiya va raqam. */
export function UserCard() {
  const user = useUser();
  if (!user) return null;
  return (
    <Card className="flex items-center gap-3 p-4">
      <span
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill bg-primary-soft font-display text-lg font-extrabold uppercase text-primary-soft-fg"
      >
        {user.first_name[0]}
        {user.last_name[0]}
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-lg font-bold">
          {user.first_name} {user.last_name}
        </p>
        <p className="text-sm tabular-nums text-ink-muted">+998 {formatPhone(user.phone)}</p>
      </div>
    </Card>
  );
}

function useLogout(api: AuthApi) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  async function logout() {
    setBusy(true);
    setError(undefined);
    try {
      await api.logout(telegramInitData());
      setUser(null);
    } catch (reason) {
      setError(reason);
      setBusy(false);
    }
  }
  return { busy, error, logout };
}

export function LogoutButton({ api }: { api: AuthApi }) {
  const { t } = useT();
  const { busy, error, logout } = useLogout(api);
  return (
    <>
      <InlineError error={error} />
      <ConfirmButton disabled={busy} onConfirm={logout}>
        {t("auth.logout")}
      </ConfirmButton>
    </>
  );
}

function NoAccess({ api, user }: { api: AuthApi; user: AuthUser }) {
  const { t } = useT();
  const { busy, error, logout } = useLogout(api);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-4 p-4 text-center">
      <h1 className="font-display text-xl font-bold">{t("auth.noAccess")}</h1>
      <p className="text-ink-muted">{t("auth.noAccessHint", { phone: `+998 ${formatPhone(user.phone)}` })}</p>
      <InlineError error={error} />
      <Button disabled={busy} onClick={logout}>
        {t("auth.otherAccount")}
      </Button>
    </main>
  );
}
