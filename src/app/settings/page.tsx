"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Globe, KeyRound, Trash2, Type, Check, ShieldCheck, Server } from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { getRateLimit, validateToken } from "@/lib/github";
import { clsx } from "clsx";

export default function SettingsPage() {
  const t = useT();
  const s = useApp();
  const [rate, setRate] = useState<{ limit: number; remaining: number; reset: number } | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!s.token) return;
    getRateLimit().then(setRate).catch(() => setRate(null));
  }, [s.token]);

  return (
    <div className="py-10">
      <div className="stencil-rule">
        <span className="label text-hazard">Settings</span>
      </div>
      <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.2rem)]">{t("settings")}</h1>

      <div className="mt-9 grid gap-6 lg:grid-cols-2">
        {/* appearance */}
        <Card className="p-6">
          <h2 className="display text-[19px]">{t("theme")}</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {(["light", "dark"] as const).map((th) => (
              <button
                key={th}
                onClick={() => s.setTheme(th)}
                className={clsx(
                  "flex items-center gap-3 rounded-[12px] border p-4 transition-all",
                  s.theme === th ? "border-hazard bg-hazard-soft" : "border-line hover:border-line-2"
                )}
              >
                {th === "light" ? <Sun size={18} /> : <Moon size={18} />}
                <span className="text-[13.5px] font-medium">{t(th)}</span>
                {s.theme === th && <Check size={15} className="ms-auto text-hazard" />}
              </button>
            ))}
          </div>

          <h2 className="display mt-8 text-[19px]">{t("language")}</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {(["en", "ar"] as const).map((l) => (
              <button
                key={l}
                onClick={() => s.setLocale(l)}
                className={clsx(
                  "flex items-center gap-3 rounded-[12px] border p-4 transition-all",
                  s.locale === l ? "border-hazard bg-hazard-soft" : "border-line hover:border-line-2"
                )}
              >
                <Globe size={18} />
                <span className="text-[13.5px] font-medium">{l === "ar" ? t("languageAr") : t("languageEn")}</span>
                {s.locale === l && <Check size={15} className="ms-auto text-hazard" />}
              </button>
            ))}
          </div>
        </Card>

        {/* editor */}
        <Card className="p-6">
          <h2 className="display text-[19px]">{t("editorSettings")}</h2>
          <div className="mt-5 space-y-5">
            <Field label={`${t("fontSize")}: ${s.fontSize}px`}>
              <input
                type="range"
                min={11}
                max={22}
                value={s.fontSize}
                onChange={(e) => s.setEditor({ fontSize: Number(e.target.value) })}
                className="w-full accent-[var(--color-hazard)]"
              />
            </Field>
            <Field label={`${t("tabSize")}: ${s.tabSize}`}>
              <input
                type="range"
                min={1}
                max={8}
                value={s.tabSize}
                onChange={(e) => s.setEditor({ tabSize: Number(e.target.value) })}
                className="w-full accent-[var(--color-hazard)]"
              />
            </Field>
            <button
              onClick={() => s.setEditor({ wordWrap: !s.wordWrap })}
              className="flex w-full items-center gap-3 rounded-[12px] border border-line p-4 text-start transition-colors hover:border-line-2"
            >
              <Type size={17} />
              <span className="text-[13.5px] font-medium">{t("wordWrap")}</span>
              <span
                className={clsx(
                  "ms-auto flex h-6 w-11 items-center rounded-full p-1 transition-colors",
                  s.wordWrap ? "bg-hazard" : "bg-line-2"
                )}
              >
                <span className={clsx("h-4 w-4 rounded-full bg-white transition-transform", s.wordWrap && "translate-x-5")} />
              </span>
            </button>
          </div>
        </Card>

        {/* account */}
        <Card className="p-6">
          <h2 className="display text-[19px]">{t("accounts")}</h2>
          {s.user ? (
            <div className="mt-5 flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.user.avatar_url} alt={s.user.login} className="h-14 w-14 rounded-full border border-line" />
              <div>
                <p className="text-[15px] font-semibold">{s.user.name || s.user.login}</p>
                <p className="tabular text-[12px] text-muted">
                  @{s.user.login} · connected via {s.method}
                </p>
              </div>
              <Button variant="danger" size="sm" className="ms-auto" onClick={() => s.clearSession()}>
                {t("disconnect")}
              </Button>
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-muted">Not connected yet.</p>
          )}

          <Field label={t("token")} className="mt-6" hint={t("tokenHelp")}>
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="github_pat_…"
              className={inputCls}
            />
          </Field>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            loading={checking}
            disabled={!tokenInput.trim()}
            onClick={async () => {
              setChecking(true);
              try {
                const me = await validateToken(tokenInput.trim());
                s.setToken(tokenInput.trim(), "pat", me);
                s.toast(t("verified"));
              } catch (e) {
                s.toast((e as Error).message, "err");
              } finally {
                setChecking(false);
              }
            }}
          >
            <KeyRound size={14} /> {t("verify")}
          </Button>

          {rate && (
            <div className="mt-6 rounded-[10px] border border-line bg-paper-2/50 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-mint" />
                <span className="label text-muted">{t("rateLimit")}</span>
                <span className="tabular ms-auto text-[12px]">
                  {rate.remaining} / {rate.limit} {t("remaining")}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-hazard transition-all"
                  style={{ width: `${Math.max(2, (rate.remaining / rate.limit) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </Card>

        {/* advanced */}
        <Card className="p-6">
          <h2 className="display text-[19px]">Advanced</h2>
          <Field label={t("clientId")} className="mt-5" hint="Used by the OAuth and device flows.">
            <input value={s.clientId} onChange={(e) => s.setClientId(e.target.value)} className={inputCls} />
          </Field>
          <Field label={t("proxyUrl")} className="mt-5" hint={t("proxyHelp")}>
            <div className="relative">
              <Server size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={s.proxy}
                onChange={(e) => s.setProxy(e.target.value)}
                placeholder="https://your-worker.workers.dev"
                className={clsx(inputCls, "ps-9")}
              />
            </div>
          </Field>

          <div className="mt-6">
            <div className="stencil-rule">
              <span className="label text-hazard">{t("danger")}</span>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              {t("wipeData")} — removes the token, the local workspace and every preference stored in this browser.
            </p>
            <Button
              variant="danger"
              className="mt-4"
              onClick={() => {
                localStorage.removeItem("gitshit-state");
                location.reload();
              }}
            >
              <Trash2 size={15} /> {t("wipeData")}
            </Button>
          </div>

          <div className="mt-6">
            <Badge tone="muted">Git Shit v1.0 · frontend only · no server, no database</Badge>
          </div>
        </Card>
      </div>
    </div>
  );
}
