"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Locale } from "./i18n";
import { translate } from "./i18n";

export type ConnectMethod = "pat" | "oauth" | "device" | "supa" | "demo";

export interface GhUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  email: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  html_url: string;
  type: string;
}

export interface WorkspaceFile {
  path: string;
  /** text content for textual files */
  content: string;
  /** data url for binary files */
  dataUrl?: string;
  size: number;
  binary: boolean;
  modified: boolean;
}

interface AppState {
  locale: Locale;
  theme: "light" | "dark";
  token: string;
  method: ConnectMethod | null;
  user: GhUser | null;
  clientId: string;
  proxy: string;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  lastRepo: string;
  workspaceName: string;
  workspace: WorkspaceFile[];
  toasts: { id: number; text: string; kind: "ok" | "err" | "info" }[];

  setLocale: (l: Locale) => void;
  setTheme: (t: "light" | "dark") => void;
  setToken: (token: string, method: ConnectMethod, user: GhUser | null) => void;
  clearSession: () => void;
  setUser: (u: GhUser) => void;
  setClientId: (v: string) => void;
  setProxy: (v: string) => void;
  setEditor: (p: Partial<Pick<AppState, "fontSize" | "tabSize" | "wordWrap">>) => void;
  setLastRepo: (v: string) => void;
  setWorkspaceName: (v: string) => void;
  setWorkspace: (files: WorkspaceFile[]) => void;
  upsertFile: (f: WorkspaceFile) => void;
  removeFile: (path: string) => void;
  moveWorkspace: (from: string, to: string) => void;
  toast: (text: string, kind?: "ok" | "err" | "info") => void;
  dismissToast: (id: number) => void;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      locale: "en",
      theme: "light",
      token: "",
      method: null,
      user: null,
      clientId: "",
      proxy: "",
      fontSize: 13,
      tabSize: 2,
      wordWrap: false,
      lastRepo: "",
      workspaceName: "My project",
      workspace: [],
      toasts: [],

      setLocale: (locale) => {
        if (typeof document !== "undefined") document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
        set({ locale });
      },
      setTheme: (theme) => {
        if (typeof document !== "undefined") document.documentElement.classList.toggle("dark", theme === "dark");
        set({ theme });
      },
      setToken: (token, method, user) => set({ token, method, user }),
      clearSession: () => set({ token: "", method: null, user: null }),
      setUser: (user) => set({ user }),
      setClientId: (clientId) => set({ clientId }),
      setProxy: (proxy) => set({ proxy }),
      setEditor: (p) => set(p as Partial<AppState>),
      setLastRepo: (lastRepo) => set({ lastRepo }),
      setWorkspaceName: (workspaceName) => set({ workspaceName }),
      setWorkspace: (workspace) => set({ workspace }),
      upsertFile: (f) => {
        const ws = get().workspace.filter((x) => x.path !== f.path);
        set({ workspace: [...ws, f].sort((a, b) => a.path.localeCompare(b.path)) });
      },
      removeFile: (path) => set({ workspace: get().workspace.filter((x) => x.path !== path) }),
      moveWorkspace: (from, to) =>
        set({
          workspace: get()
            .workspace.map((f) => (f.path === from || f.path.startsWith(from + "/") ? { ...f, path: to + f.path.slice(from.length) } : f))
            .sort((a, b) => a.path.localeCompare(b.path)),
        }),
      toast: (text, kind = "ok") => {
        const id = Date.now() + Math.random();
        set({ toasts: [...get().toasts, { id, text, kind }] });
        setTimeout(() => get().dismissToast(id), 4200);
      },
      dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
    }),
    {
      name: "gitshit-state",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        locale: s.locale,
        theme: s.theme,
        token: s.token,
        method: s.method,
        user: s.user,
        clientId: s.clientId,
        proxy: s.proxy,
        fontSize: s.fontSize,
        tabSize: s.tabSize,
        wordWrap: s.wordWrap,
        lastRepo: s.lastRepo,
        workspaceName: s.workspaceName,
        workspace: s.workspace.filter((f) => f.size < 400_000),
      }),
    }
  )
);

export function useT() {
  const locale = useApp((s) => s.locale);
  return (key: string) => translate(locale, key);
}
