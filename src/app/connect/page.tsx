"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import { motion, AnimatePresence } from "framer-motion";
import { KeyRound, Globe, Smartphone, Plug, Check, ArrowRight, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { useApp, useT, type ConnectMethod } from "@/lib/store";
import { Button, Card, Field, inputCls, Logo } from "@/components/ui";
import { exchangeCode, deviceRequest, devicePoll, oauthUrl, validateToken, getMe, GhError } from "@/lib/github";

const METHODS: { key: ConnectMethod; icon: typeof KeyRound; titleKey: string; helpKey: string; step: string }[] = [
  { key: "pat", icon: KeyRound, titleKey: "token", helpKey: "tokenHelp", step: "01" },
  { key: "supa", icon: Plug, titleKey: "supa", helpKey: "supaHelp", step: "02" },
  { key: "oauth", icon: Globe, titleKey: "oauth", helpKey: "oauthHelp", step: "03" },
  { key: "device", icon: Smartphone, titleKey: "device", helpKey: "deviceHelp", step: "04" },
];

function ConnectInner() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { setToken, setUser, clientId, setClientId, proxy, setProxy, toast, user, token } = useApp();

  const [method, setMethod] = useState<ConnectMethod>("pat");
  const [pat, setPat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [code, setCode] = useState("");
  const [log, setLog] = useState<{ at: string; text: string; ok: boolean }[]>([]);
  const [device, setDevice] = useState<{ user_code: string; verification_uri: string; expires_in: number; interval: number; device_code: string } | null>(null);
  const [deviceLeft, setDeviceLeft] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const redirectUri = typeof window !== "undefined" ? `${window.location.origin}/connect` : "";
  const pushLog = (text: string, ok = true) =>
    setLog((l) => [...l, { at: new Date().toLocaleTimeString(), text, ok }]);

  async function finishWithToken(tok: string, m: ConnectMethod) {
    setBusy(true);
    try {
      const me = await validateToken(tok);
      setToken(tok, m, me);
      setUser(me);
      setOk(true);
      pushLog(`Token accepted — authenticated as ${me.login}`, true);
      pushLog("Scopes verified, session stored locally in this browser", true);
      toast(t("verified"));
      setTimeout(() => router.push("/"), 1200);
    } catch (e) {
      const msg = e instanceof GhError ? e.message : "Connection failed";
      setError(msg);
      pushLog(msg, false);
    } finally {
      setBusy(false);
    }
  }

  /* --- OAuth return: ?code=... --- */
  useEffect(() => {
    const c = params.get("code");
    const state = params.get("state");
    const stored = typeof window !== "undefined" ? sessionStorage.getItem("gs_oauth_state") : null;
    if (c && (!state || state === stored || !stored)) {
      setCode(c);
      setMethod("oauth");
      pushLog(`GitHub redirected back with an authorization code (${c.slice(0, 8)}…)`, true);
      if (clientId) {
        exchangeCode(c, clientId, redirectUri, proxy)
          .then((tok) => finishWithToken(tok, "oauth"))
          .catch((e: Error) => {
            setError(e.message);
            pushLog(e.message, false);
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  /* --- device polling --- */
  useEffect(() => {
    if (!device) return;
    setDeviceLeft(device.expires_in);
    const tick = setInterval(() => setDeviceLeft((s) => Math.max(0, s - 1)), 1000);
    const poll = setInterval(async () => {
      try {
        const tok = await devicePoll(clientId, device.device_code, proxy);
        clearInterval(poll);
        clearInterval(tick);
        setDevice(null);
        finishWithToken(tok, "device");
      } catch (e) {
        const code = (e as GhError).message;
        if (code !== "authorization_pending" && code !== "slow_down") {
          clearInterval(poll);
          clearInterval(tick);
          setError(String((e as Error).message));
          pushLog(String((e as Error).message), false);
        }
      }
    }, Math.max(3, device.interval) * 1000);
    pollRef.current = poll;
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device]);

  const statusChips = useMemo(
    () => [
      { label: "Session stored locally", done: !!token },
      { label: "Account identity fetched", done: !!user },
      { label: "GitHub API reachable", done: ok },
    ],
    [token, user, ok]
  );

  return (
    <div className="py-10">
      <div className="stencil-rule">
        <span className="label text-hazard">Connect / {t("step")} 1 of 1</span>
      </div>
      <h1 className="display mt-4 max-w-[16ch] text-[clamp(2.3rem,5.5vw,3.8rem)]">
        Four ways in. <span className="text-hazard">Pick one.</span>
      </h1>
      <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.8] text-muted">{t("proxyHelp")}</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
        {/* method rail */}
        <div className="space-y-3">
          {METHODS.map((m) => {
            const active = method === m.key;
            return (
              <button
                key={m.key}
                onClick={() => {
                  setMethod(m.key);
                  setError("");
                }}
                className={clsx(
                  "relative flex w-full items-start gap-4 rounded-[14px] border p-4 text-start transition-all",
                  active ? "border-hazard bg-hazard-soft" : "border-line bg-card hover:border-line-2"
                )}
              >
                <span
                  className={clsx(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-[11px]",
                    active ? "bg-hazard text-white" : "bg-paper-2 text-ink-2"
                  )}
                >
                  <m.icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-[14.5px] font-semibold">{t(m.titleKey)}</span>
                    <span className="tabular ms-auto text-[11px] text-muted">{m.step}</span>
                  </span>
                  <span className="mt-1 block text-[12.5px] leading-relaxed text-muted">{t(m.helpKey)}</span>
                </span>
              </button>
            );
          })}

          <Card className="p-5">
            <div className="stencil-rule">
              <span className="label text-muted">Connection status</span>
            </div>
            <div className="mt-4 space-y-2.5">
              {statusChips.map((c) => (
                <div key={c.label} className="flex items-center gap-2.5 text-[12.5px]">
                  <span
                    className={clsx(
                      "grid h-5 w-5 place-items-center rounded-full",
                      c.done ? "bg-mint text-white" : "bg-paper-2 text-muted"
                    )}
                  >
                    {c.done ? <Check size={12} /> : <span className="h-1.5 w-1.5 rounded-full bg-line-2" />}
                  </span>
                  <span className={c.done ? "text-ink" : "text-muted"}>{c.label}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* panel */}
        <Card className="relative overflow-hidden">
          <div className="hazard-bar h-[5px] w-full opacity-90" />
          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={method}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22 }}
              >
                {method === "pat" && (
                  <div>
                    <h2 className="display text-[24px]">{t("token")}</h2>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("tokenHelp")}</p>
                    <div className="mt-6 space-y-4">
                      <Field label={t("token")} hint="ghp_… / github_pat_…">
                        <input
                          type="password"
                          value={pat}
                          onChange={(e) => setPat(e.target.value)}
                          placeholder="github_pat_XXXXXXXXXXXX"
                          className={inputCls}
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </Field>
                      <Button
                        variant="primary"
                        loading={busy}
                        disabled={!pat.trim()}
                        onClick={() => finishWithToken(pat.trim(), "pat")}
                      >
                        {t("connectToken")} <ArrowRight size={16} />
                      </Button>
                    </div>
                  </div>
                )}

                {method === "supa" && (
                  <div>
                    <h2 className="display text-[24px]">{t("supa")}</h2>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("supaHelp")}</p>
                    <button
                      onClick={() => {
                        if (!clientId) {
                          setMethod("oauth");
                          setError("Add your OAuth app client ID first.");
                          return;
                        }
                        const state = Math.random().toString(36).slice(2);
                        sessionStorage.setItem("gs_oauth_state", state);
                        window.location.href = oauthUrl(clientId, redirectUri, state);
                      }}
                      className="mt-6 flex h-14 w-full items-center justify-center gap-3 rounded-[12px] bg-ink text-[16px] font-semibold text-paper transition-transform hover:-translate-y-[1px]"
                    >
                      <Logo size={24} />
                      {t("supa")}
                      <ArrowRight size={18} />
                    </button>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <Field label={t("clientId")}>
                        <input
                          value={clientId}
                          onChange={(e) => setClientId(e.target.value)}
                          placeholder="Iv1.abcdef1234567890"
                          className={inputCls}
                        />
                      </Field>
                      <Field label={t("proxyUrl")} hint={t("proxyHelp")}>
                        <input
                          value={proxy}
                          onChange={(e) => setProxy(e.target.value)}
                          placeholder="https://your-worker.workers.dev"
                          className={inputCls}
                        />
                      </Field>
                    </div>
                  </div>
                )}

                {method === "oauth" && (
                  <div>
                    <h2 className="display text-[24px]">{t("oauth")}</h2>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("oauthHelp")}</p>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <Field label={t("clientId")}>
                        <input value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputCls} placeholder="Iv1.…" />
                      </Field>
                      <Field label={t("proxyUrl")} hint="Cloudflare Worker / Vercel Function that POSTs to login/oauth/access_token">
                        <input value={proxy} onChange={(e) => setProxy(e.target.value)} className={inputCls} placeholder="https://…" />
                      </Field>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Button
                        variant="primary"
                        disabled={!clientId}
                        onClick={() => {
                          const state = Math.random().toString(36).slice(2);
                          sessionStorage.setItem("gs_oauth_state", state);
                          pushLog("Redirecting to github.com/login/oauth/authorize…", true);
                          window.location.href = oauthUrl(clientId, redirectUri, state);
                        }}
                      >
                        Continue to GitHub <ExternalLink size={15} />
                      </Button>
                      <span className="tabular text-[11px] text-muted">redirect_uri: {redirectUri}</span>
                    </div>

                    <div className="mt-6 rounded-[12px] border border-line bg-paper-2/50 p-4">
                      <span className="label text-muted">Already have a code?</span>
                      <div className="mt-3 flex gap-2">
                        <input
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          placeholder="Paste the ?code= value"
                          className={inputCls}
                        />
                        <Button
                          variant="outline"
                          loading={busy}
                          disabled={!code.trim() || !clientId}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              const tok = await exchangeCode(code.trim(), clientId, redirectUri, proxy);
                              await finishWithToken(tok, "oauth");
                            } catch (e) {
                              setError((e as Error).message);
                              pushLog((e as Error).message, false);
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          {t("verify")}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {method === "device" && (
                  <div>
                    <h2 className="display text-[24px]">{t("device")}</h2>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("deviceHelp")}</p>

                    {!device ? (
                      <div className="mt-6 space-y-4">
                        <Field label={t("clientId")}>
                          <input value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputCls} placeholder="Iv1.…" />
                        </Field>
                        <Button
                          variant="primary"
                          loading={busy}
                          disabled={!clientId}
                          onClick={async () => {
                            setBusy(true);
                            setError("");
                            try {
                              const d = await deviceRequest(clientId, proxy);
                              setDevice(d);
                              pushLog(`Device code issued — enter ${d.user_code} at ${d.verification_uri}`, true);
                            } catch (e) {
                              setError((e as Error).message);
                              pushLog((e as Error).message, false);
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          Start device flow <ArrowRight size={16} />
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-6">
                        <div className="rounded-[14px] border border-line bg-paper-2/50 p-6 text-center">
                          <span className="label text-muted">Enter this code</span>
                          <div className="tabular mt-3 text-[clamp(2.2rem,7vw,3.4rem)] font-semibold tracking-[0.18em] text-ink">
                            {device.user_code}
                          </div>
                          <a
                            href={device.verification_uri}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-tech hover:underline"
                          >
                            {device.verification_uri} <ExternalLink size={14} />
                          </a>
                          <div className="mt-5 flex items-center justify-center gap-2">
                            <Loader2 size={15} className="animate-spin text-hazard" />
                            <span className="tabular text-[12.5px] text-muted">
                              Waiting for approval… {Math.floor(deviceLeft / 60)}:
                              {String(deviceLeft % 60).padStart(2, "0")} left
                            </span>
                          </div>
                        </div>
                        <Button variant="ghost" className="mt-4" onClick={() => setDevice(null)}>
                          {t("cancel")}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {error && (
              <div className="mt-6 rounded-[10px] border border-hazard/40 bg-hazard-soft px-4 py-3 text-[13px] text-hazard-2">
                {t("failed")}: {error}
              </div>
            )}

            {ok && (
              <div className="mt-6 flex items-center gap-3 rounded-[10px] border border-mint/40 bg-mint/10 px-4 py-3 text-[13px] text-mint">
                <ShieldCheck size={17} /> {t("verified")}
              </div>
            )}

            {/* live log */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <span className="label text-muted">Handshake log</span>
                {log.length > 0 && (
                  <button onClick={() => setLog([])} className="text-[11px] text-muted hover:text-ink">
                    {t("close")}
                  </button>
                )}
              </div>
              <div className="thin-scroll mt-3 max-h-[190px] overflow-auto rounded-[10px] bg-graphite p-3 font-mono text-[11.5px] leading-relaxed text-graphite-text">
                {log.length === 0 ? (
                  <div className="text-muted">› waiting for a connection attempt…</div>
                ) : (
                  log.map((l, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="text-muted">{l.at}</span>
                      <span className={l.ok ? "text-[#7ee2a8]" : "text-[#ff8f70]"}>{l.ok ? "✓" : "✕"}</span>
                      <span>{l.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function ConnectPage() {
  return (
    <Suspense fallback={<div className="py-20" />}>
      <ConnectInner />
    </Suspense>
  );
}
