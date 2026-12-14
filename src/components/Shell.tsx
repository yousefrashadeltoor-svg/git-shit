"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Home,
  FolderGit2,
  Compass,
  Code2,
  CircleDot,
  GitPullRequest,
  Bell,
  Plus,
  User,
  Settings as SettingsIcon,
  Search,
  Sun,
  Moon,
  Globe,
  LogOut,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { useT } from "@/lib/store";
import { Logo } from "./ui";
import { getRateLimit, listNotifications } from "@/lib/github";

const NAV = [
  { key: "home", href: "/", icon: Home, label: "home" },
  { key: "repos", href: "/repositories", icon: FolderGit2, label: "repos" },
  { key: "explore", href: "/search", icon: Compass, label: "explore" },
  { key: "editor", href: "/editor", icon: Code2, label: "editor" },
  { key: "issues", href: "/issues", icon: CircleDot, label: "issues" },
  { key: "pulls", href: "/pulls", icon: GitPullRequest, label: "pulls" },
  { key: "notifications", href: "/notifications", icon: Bell, label: "notifications" },
  { key: "new", href: "/new", icon: Plus, label: "newRepo" },
  { key: "profile", href: "/profile", icon: User, label: "profile" },
  { key: "settings", href: "/settings", icon: SettingsIcon, label: "settings" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const locale = useApp((s) => s.locale);
  const setLocale = useApp((s) => s.setLocale);
  const user = useApp((s) => s.user);
  const token = useApp((s) => s.token);
  const clearSession = useApp((s) => s.clearSession);
  const [query, setQuery] = useState("");
  const [rate, setRate] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!token) return;
    getRateLimit()
      .then((r) => setRate(r.remaining))
      .catch(() => setRate(null));
    listNotifications(false)
      .then((n) => setUnread(n.filter((x) => x.unread).length))
      .catch(() => setUnread(0));
  }, [token, pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="relative min-h-dvh pb-28">
      {/* ---------------- top bar ---------------- */}
      <header className="sticky top-0 z-[90] border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-[62px] max-w-[1560px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <Logo size={30} />
            <span className="display hidden text-[19px] sm:block">
              Git<span className="text-hazard">Shit</span>
            </span>
          </Link>

          <span className="hidden h-6 w-px bg-line sm:block" />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/search?q=${encodeURIComponent(query)}`);
            }}
            className="relative flex-1 sm:max-w-[420px]"
          >
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-9 w-full rounded-full border border-line-2 bg-card ps-9 pe-12 text-[13.5px] outline-none transition-colors placeholder:text-muted/70 focus:border-hazard"
            />
            <kbd className="tabular pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded border border-line-2 px-1.5 text-[10px] text-muted sm:block">
              ⌘K
            </kbd>
          </form>

          <div className="ms-auto flex items-center gap-1.5">
            {rate !== null && (
              <span className="tabular hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px] text-muted lg:flex">
                <span className={clsx("h-1.5 w-1.5 rounded-full", rate > 100 ? "bg-mint" : "bg-hazard")} />
                {rate} {t("remaining")}
              </span>
            )}

            <button
              onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
              title={t("language")}
              className="flex h-9 items-center gap-1.5 rounded-full border border-line-2 px-2.5 text-[12px] font-medium text-ink-2 transition-colors hover:border-ink"
            >
              <Globe size={15} />
              <span className="hidden sm:inline">{locale === "ar" ? "EN" : "ع"}</span>
            </button>

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={t("theme")}
              className="grid h-9 w-9 place-items-center rounded-full border border-line-2 text-ink-2 transition-colors hover:border-ink"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link href="/profile" className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={user.avatar_url} alt={user.login} className="h-9 w-9 rounded-full border border-line-2 object-cover" />
                </Link>
                <button
                  onClick={() => {
                    clearSession();
                    router.push("/connect");
                  }}
                  title={t("signOut")}
                  className="grid h-9 w-9 place-items-center rounded-full border border-line-2 text-muted transition-colors hover:border-hazard hover:text-hazard"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <Link
                href="/connect"
                className="h-9 rounded-full bg-hazard px-4 text-[13px] font-semibold leading-9 text-white transition-colors hover:bg-hazard-2"
              >
                {t("connect")}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ---------------- content ---------------- */}
      <main className="mx-auto max-w-[1560px] px-4 sm:px-6">{children}</main>

      {/* ---------------- floating task dock ---------------- */}
      <nav className="fixed inset-x-0 bottom-4 z-[100] flex justify-center px-3" aria-label="Primary">
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.15 }}
          className="thin-scroll flex max-w-[calc(100vw-1.5rem)] items-center gap-1 overflow-x-auto rounded-[22px] border border-line-2 bg-card/92 px-2 py-2 shadow-[0_22px_50px_-18px_rgba(20,18,15,0.5)] backdrop-blur-xl"
        >
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const isNotif = item.key === "notifications";
            return (
              <Link
                key={item.key}
                href={item.href}
                className="group relative flex h-11 shrink-0 items-center gap-2 rounded-[16px] px-3 transition-colors"
                aria-label={t(item.label)}
              >
                {active && (
                  <motion.span
                    layoutId="dock-active"
                    className="absolute inset-0 rounded-[16px] bg-hazard-2"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className={clsx("relative z-10 flex items-center gap-2", active ? "text-white" : "text-ink-2")}>
                  <Icon size={18} strokeWidth={2} />
                  <span
                    className={clsx(
                      "label hidden transition-opacity md:inline",
                      active ? "text-white" : "text-muted group-hover:text-ink"
                    )}
                  >
                    {t(item.label)}
                  </span>
                </span>
                {isNotif && unread > 0 && (
                  <span className="tabular absolute -end-0.5 -top-0.5 z-20 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-card bg-hazard px-1 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </Link>
            );
          })}
        </motion.div>
      </nav>
    </div>
  );
}
