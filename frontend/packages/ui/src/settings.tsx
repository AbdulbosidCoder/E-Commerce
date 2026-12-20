"use client";

import { cn } from "./cn";
import { Badge } from "./components/Badge";
import { Button } from "./components/Button";
import { Card } from "./components/Card";
import { Icon, LanguagePicker, PageHeader, Photo, Price, Screen } from "./components/mobile";
import { useAccent, useT, useThemeName } from "./hooks";
import { applyAccent, applyTheme } from "./theme";
import { type AccentName, accents, type ThemeName, themes } from "./tokens";

const THEMES = [
  { name: "light", label: "theme.whiteGreen" },
  { name: "dark", label: "theme.blackGreen" },
] as const;
const ACCENTS = Object.keys(accents) as AccentName[];
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const palette = (theme: ThemeName, accent: AccentName) => ({ ...themes[theme], ...accents[accent][theme] });

/** Til, mavzu va asosiy rang: xaridor va sotuvchi panelida bir xil. */
export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { t } = useT();
  const theme = useThemeName();
  const accent = useAccent();
  return (
    <>
      <PageHeader title={t("menu.settings")} onBack={onBack} />
      <Screen>
        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("common.language")}</h2>
          <LanguagePicker />
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("theme.toggle")}</h2>
          <div role="group" aria-label={t("theme.toggle")} className="grid grid-cols-2 gap-3">
            {THEMES.map(({ name, label }) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === theme}
                onClick={() => applyTheme(name)}
                className={cn(
                  "flex flex-col gap-2 rounded-lg border-2 p-2 text-left",
                  name === theme ? "border-primary" : "border-line",
                  FOCUS,
                )}
              >
                <ThemeSample colors={palette(name, accent)} />
                <span className="flex min-h-[24px] w-full items-center justify-between gap-1 px-1 text-sm font-semibold">
                  {t(label)}
                  {name === theme && (
                    <span className="text-primary">
                      <Icon name="check" size={18} />
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("settings.accent")}</h2>
          <div role="group" aria-label={t("settings.accent")} className="flex justify-between gap-2">
            {ACCENTS.map((name) => {
              const colors = palette(theme, name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === accent}
                  onClick={() => applyAccent(name)}
                  className={cn("flex flex-1 flex-col items-center gap-1.5 rounded-md text-xs font-medium text-ink-muted", FOCUS)}
                >
                  <span
                    className={cn(
                      "h-11 w-11 rounded-pill border-2 p-[3px]",
                      name === accent ? "border-primary" : "border-transparent",
                    )}
                  >
                    <span
                      className="flex h-full w-full items-center justify-center rounded-pill"
                      style={{ background: colors.primary, color: colors["primary-fg"] }}
                    >
                      {name === accent && <Icon name="check" size={16} />}
                    </span>
                  </span>
                  {t(`accent.${name}`)}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("settings.preview")}</h2>
          <div className="flex items-center gap-3 rounded-lg border border-line bg-bg p-2.5">
            <Photo src={null} alt="" className="h-14 w-14 shrink-0 rounded-md" />
            <span className="min-w-0 flex-1">
              <Price amount={240_000} />
              <span className="block truncate text-sm text-ink-muted">{t("settings.sample")}</span>
            </span>
            <Badge tone="success">{t("product.status.active")}</Badge>
          </div>
          {/* Faqat rang namunasi: bosilmaydi. */}
          <Button aria-hidden="true" tabIndex={-1} className="pointer-events-none">
            {t("product.addToCart")}
          </Button>
        </Card>
        <p className="px-1 text-sm text-ink-muted">{t("settings.note")}</p>
      </Screen>
    </>
  );
}

/** Mavzuning kichik rasmi: ranglar ekrandagidan emas, o'sha mavzuning o'zidan olinadi. */
function ThemeSample({ colors }: { colors: ReturnType<typeof palette> }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-[88px] w-full flex-col gap-1.5 rounded-md border p-2.5"
      style={{ background: colors.bg, borderColor: colors.line }}
    >
      <span className="h-2 w-1/2 rounded-pill" style={{ background: colors.primary }} />
      <span className="flex flex-1 gap-1.5">
        <span className="flex-1 rounded-sm" style={{ background: colors["surface-2"] }} />
        <span className="flex-1 rounded-sm" style={{ background: colors["surface-2"] }} />
      </span>
      <span className="h-2.5 rounded-pill" style={{ background: colors.primary }} />
    </span>
  );
}
