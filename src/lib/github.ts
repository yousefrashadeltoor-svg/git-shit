"use client";

import { useApp } from "./store";

export const API = "https://api.github.com";

export class GhError extends Error {
  status: number;
  documentation_url?: string;
  constructor(message: string, status: number, documentation_url?: string) {
    super(message);
    this.status = status;
    this.documentation_url = documentation_url;
  }
}

function token(): string {
  return useApp.getState().token;
}

export interface GhList<T> {
  items?: T[];
  total_count?: number;
}

export interface Repo {
  id: number;
  name: string;
  full_name: string;
  owner: { login: string; avatar_url: string; type: string };
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  default_branch: string;
  private: boolean;
  fork: boolean;
  archived: boolean;
  disabled: boolean;
  visibility?: string;
  topics?: string[];
  license: { key: string; name: string; spdx_id: string } | null;
  size: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  has_issues?: boolean;
  has_wiki?: boolean;
  allow_forking?: boolean;
}

export interface GhContent {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string | null;
  type: "file" | "dir" | "symlink" | "submodule";
  content?: string;
  encoding?: string;
  _links?: { self: string; git: string; html: string };
}

export interface GhTreeEntry {
  path: string;
  mode: string;
  type: "blob" | "tree" | "commit";
  sha: string;
  size?: number;
  url?: string;
}

export interface GhCommit {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { name: string; email: string; date: string };
  };
  author: { login: string; avatar_url: string } | null;
  stats?: { additions: number; deletions: number; total: number };
}

export interface GhIssue {
  id: number;
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  user: { login: string; avatar_url: string };
  labels: { id: number; name: string; color: string }[];
  comments: number;
  created_at: string;
  updated_at: string;
  pull_request?: unknown;
}

export interface GhBranch {
  name: string;
  commit: { sha: string };
  protected: boolean;
}

export interface GhNotification {
  id: string;
  unread: boolean;
  reason: string;
  updated_at: string;
  subject: { title: string; url: string | null; type: string; latest_comment_url?: string | null };
  repository: { full_name: string; html_url: string; owner: { login: string; avatar_url: string } };
}

export interface GhLabel {
  id: number;
  name: string;
  color: string;
  description: string | null;
}

function headers(extra: Record<string, string> = {}): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
    ...extra,
  };
}

export async function gh<T = unknown>(path: string, init: RequestInit = {}, timeoutMs = 45000): Promise<T> {
  const url = path.startsWith("http") ? path : API + path;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      headers: headers((init.headers as Record<string, string>) || {}),
      signal: init.signal ?? ctrl.signal,
      cache: "no-store",
    });
    const text = await res.text();
    const data = text ? safeJson(text) : null;
    if (!res.ok) {
      const msg =
        (data && (data.message as string)) ||
        (res.status === 403 ? "API rate limit exceeded or access denied" : `Request failed (${res.status})`);
      throw new GhError(msg, res.status, data?.documentation_url);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function safeJson(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return { message: text.slice(0, 300) };
  }
}

/* ------------------------------- base64 ------------------------------- */

export function encodeB64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function decodeB64(b64: string): string {
  const clean = b64.replace(/\n/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function b64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64.replace(/\n/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function bytesToB64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/* -------------------------------- user -------------------------------- */

export const getMe = () => gh<import("./store").GhUser>("/user");

export const getUser = (login: string) => gh<import("./store").GhUser>(`/users/${encodeURIComponent(login)}`);

export const updateMe = (patch: Record<string, string | null>) =>
  gh<import("./store").GhUser>("/user", { method: "PATCH", body: JSON.stringify(patch) });

export async function getRateLimit() {
  const r = await gh<{ resources: { core: { limit: number; remaining: number; reset: number } } }>("/rate_limit");
  return r.resources.core;
}

export const getUserRepos = (login: string, per_page = 100) =>
  gh<Repo[]>(`/users/${encodeURIComponent(login)}/repos?per_page=${per_page}&sort=updated&type=owner`);

export const listOrgs = () => gh<{ login: string; avatar_url: string }[]>("/user/orgs");

/* ------------------------------ repositories ------------------------------ */

export async function listRepos(opts: {
  type?: "all" | "owner" | "public" | "private" | "member";
  sort?: "created" | "updated" | "pushed" | "full_name";
  direction?: "asc" | "desc";
  per_page?: number;
  page?: number;
}): Promise<Repo[]> {
  const params = new URLSearchParams({
    type: opts.type || "all",
    sort: opts.sort || "updated",
    direction: opts.direction || "desc",
    per_page: String(opts.per_page || 30),
    page: String(opts.page || 1),
  });
  return gh<Repo[]>(`/user/repos?${params.toString()}`);
}

export const getRepo = (o: string, r: string) => gh<Repo>(`/repos/${o}/${r}`);

export const listBranches = (o: string, r: string) => gh<GhBranch[]>(`/repos/${o}/${r}/branches?per_page=100`);

export const listCommits = (o: string, r: string, ref?: string, path?: string) => {
  const p = new URLSearchParams({ per_page: "30" });
  if (ref) p.set("sha", ref);
  if (path) p.set("path", path);
  return gh<GhCommit[]>(`/repos/${o}/${r}/commits?${p.toString()}`);
};

export const listIssues = (o: string, r: string, state: "open" | "closed" | "all" = "open") =>
  gh<GhIssue[]>(`/repos/${o}/${r}/issues?state=${state}&per_page=30`);

export const listPulls = (o: string, r: string, state: "open" | "closed" | "all" = "open") =>
  gh<GhIssue[]>(`/repos/${o}/${r}/pulls?state=${state}&per_page=30`);

export const listContributors = (o: string, r: string) =>
  gh<{ login: string; avatar_url: string; contributions: number }[]>(`/repos/${o}/${r}/contributors?per_page=12`);

export const listLanguages = (o: string, r: string) => gh<Record<string, number>>(`/repos/${o}/${r}/languages`);

export const listLabels = (o: string, r: string) => gh<GhLabel[]>(`/repos/${o}/${r}/labels?per_page=50`);

export const createRepo = (body: {
  name: string;
  description?: string;
  private?: boolean;
  auto_init?: boolean;
  gitignore_template?: string;
  license_template?: string;
  homepage?: string;
  has_issues?: boolean;
  has_wiki?: boolean;
}) => gh<Repo>("/user/repos", { method: "POST", body: JSON.stringify(body) });

export const updateRepo = (
  o: string,
  r: string,
  body: Partial<{ description: string; homepage: string; private: boolean; archived: boolean; default_branch: string; has_issues: boolean; has_wiki: boolean }>
) => gh<Repo>(`/repos/${o}/${r}`, { method: "PATCH", body: JSON.stringify(body) });

export const deleteRepo = (o: string, r: string) => gh<unknown>(`/repos/${o}/${r}`, { method: "DELETE" });

export const starRepo = (o: string, r: string) =>
  gh<unknown>(`/user/starred/${o}/${r}`, { method: "PUT", headers: { "Content-Length": "0" } });

export const unstarRepo = (o: string, r: string) => gh<unknown>(`/user/starred/${o}/${r}`, { method: "DELETE" });

export const isStarred = async (o: string, r: string) => {
  try {
    await gh<unknown>(`/user/starred/${o}/${r}`);
    return true;
  } catch {
    return false;
  }
};

export const forkRepo = (o: string, r: string) => gh<Repo>(`/repos/${o}/${r}/forks`, { method: "POST", body: "{}" });

export const listStarred = (login: string) =>
  gh<Repo[]>(`/users/${encodeURIComponent(login)}/starred?per_page=30&sort=updated`);

/* --------------------------------- tree --------------------------------- */

export const getTree = (o: string, r: string, ref: string, recursive = true) =>
  gh<{ sha: string; tree: GhTreeEntry[]; truncated: boolean }>(
    `/repos/${o}/${r}/git/trees/${encodeURIComponent(ref)}?recursive=${recursive ? 1 : 0}`
  );

export const getContent = (o: string, r: string, path: string, ref: string) =>
  gh<GhContent | GhContent[]>(`/repos/${o}/${r}/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`);

export async function getFile(o: string, r: string, path: string, ref: string) {
  const res = await gh<GhContent>(`/repos/${o}/${r}/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`);
  return res;
}

export const getReadme = (o: string, r: string, ref?: string) =>
  gh<GhContent>(`/repos/${o}/${r}/readme${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`);

export function encodePath(path: string): string {
  return path
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
}

/* ------------------------------ git database ------------------------------ */

export const createBlob = (o: string, r: string, body: { content: string; encoding: "base64" | "utf-8" }) =>
  gh<{ sha: string }>(`/repos/${o}/${r}/git/blobs`, { method: "POST", body: JSON.stringify(body) });

export const createTree = (
  o: string,
  r: string,
  tree: { path: string; mode: string; type: "blob" | "tree" | "commit"; sha: string | null }[],
  base_tree?: string
) =>
  gh<{ sha: string }>(`/repos/${o}/${r}/git/trees`, {
    method: "POST",
    body: JSON.stringify(base_tree ? { base_tree, tree } : { tree }),
  });

export const createCommit = (
  o: string,
  r: string,
  message: string,
  tree: string,
  parents: string[],
  author?: { name: string; email: string }
) =>
  gh<{ sha: string; html_url: string }>(`/repos/${o}/${r}/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message, tree, parents, ...(author ? { author } : {}) }),
  });

export const updateRef = (o: string, r: string, ref: string, sha: string, force = false) =>
  gh<{ object: { sha: string } }>(`/repos/${o}/${r}/git/refs/heads/${encodeURIComponent(ref)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha, force }),
  });

export const createRef = (o: string, r: string, ref: string, sha: string) =>
  gh<unknown>(`/repos/${o}/${r}/git/refs`, {
    method: "POST",
    body: JSON.stringify({ ref: `refs/heads/${ref}`, sha }),
  });

export interface CommitFile {
  path: string;
  /** base64 payload */
  base64?: string;
  text?: string;
  del?: boolean;
}

/**
 * One atomic push: blobs -> tree -> commit -> ref. Handles create, update,
 * rename/move (del + add), deletes and large binary files in a single commit.
 */
export async function commitFiles(
  o: string,
  r: string,
  branch: string,
  message: string,
  files: CommitFile[]
): Promise<{ sha: string; html_url: string }> {
  // A freshly created repository has no commits yet: fall back to a root commit.
  let headSha: string | null = null;
  try {
    const head = await gh<{ object: { sha: string } }>(`/repos/${o}/${r}/git/ref/heads/${encodeURIComponent(branch)}`);
    headSha = head.object.sha;
  } catch {
    headSha = null;
  }

  const entries: { path: string; mode: string; type: "blob" | "tree" | "commit"; sha: string | null }[] = [];
  for (const f of files) {
    if (f.del) {
      entries.push({ path: f.path, mode: "100644", type: "blob", sha: null });
      continue;
    }
    const blob = await createBlob(
      o,
      r,
      f.base64
        ? { content: f.base64, encoding: "base64" }
        : { content: f.text ?? "", encoding: "utf-8" }
    );
    entries.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
  }

  const tree = await createTree(o, r, entries, headSha ?? undefined);
  const commit = await createCommit(o, r, message, tree.sha, headSha ? [headSha] : []);
  if (headSha) await updateRef(o, r, branch, commit.sha);
  else await createRef(o, r, branch, commit.sha);
  return commit;
}

export async function commitBinaryFile(o: string, r: string, branch: string, message: string, path: string, bytes: Uint8Array) {
  return commitFiles(o, r, branch, message, [{ path, base64: bytesToB64(bytes) }]);
}

/* --------------------------------- search --------------------------------- */

export const searchRepos = (q: string, per_page = 20) =>
  gh<{ total_count: number; items: Repo[] }>(
    `/search/repositories?q=${encodeURIComponent(q)}&per_page=${per_page}&sort=updated`
  );

export const searchCode = (q: string) =>
  gh<{ total_count: number; items: { name: string; path: string; repository: Repo; html_url: string }[] }>(
    `/search/code?q=${encodeURIComponent(q)}&per_page=20`
  );

export const searchUsers = (q: string) =>
  gh<{ total_count: number; items: import("./store").GhUser[] }>(
    `/search/users?q=${encodeURIComponent(q)}&per_page=20`
  );

/* ----------------------------- notifications ----------------------------- */

export const listNotifications = (all = false) =>
  gh<GhNotification[]>(`/notifications?all=${all ? "true" : "false"}&per_page=40`);

export const markNotificationRead = (id: string) =>
  gh<unknown>(`/notifications/threads/${id}`, { method: "PATCH", headers: { "Content-Length": "0" } });

export const markAllRead = () =>
  gh<unknown>("/notifications", {
    method: "PUT",
    body: JSON.stringify({ last_read_at: new Date().toISOString() }),
  });

/* ------------------------------ auth flows ------------------------------ */

/** (2) OAuth web flow — builds the consent URL. */
export function oauthUrl(clientId: string, redirectUri: string, state: string) {
  const p = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "repo read:org notifications workflow user",
    state,
  });
  return `https://github.com/login/oauth/authorize?${p.toString()}`;
}

/**
 * (2)/(3) Exchange an OAuth code for a token.
 * Browser CORS blocks github.com/login/oauth/access_token, so when a proxy is
 * configured we route through it. The proxy contract accepts JSON
 * { code, client_id, redirect_uri } and returns { access_token }.
 */
export async function exchangeCode(code: string, clientId: string, redirectUri: string, proxy: string): Promise<string> {
  const params = new URLSearchParams({
    client_id: clientId,
    code,
    redirect_uri: redirectUri,
    scope: "repo read:org notifications workflow user",
  });
  const target = "https://github.com/login/oauth/access_token";
  const attempts: RequestInit[] = [];
  if (proxy) {
    const url = proxy.includes("{url}")
      ? proxy.replace("{url}", encodeURIComponent(target))
      : proxy.replace(/\/$/, "") + "/?url=" + encodeURIComponent(target);
    attempts.push({
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: params.toString(),
      mode: "cors",
    } as RequestInit);
    attempts.push({
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ code, client_id: clientId, redirect_uri: redirectUri }),
    });
    for (const init of attempts) {
      try {
        const res = await fetch(url, init);
        const data = safeJson(await res.text()) as { access_token?: string; error?: string; error_description?: string };
        if (data?.access_token) return data.access_token;
      } catch {
        /* try next */
      }
    }
  }
  // Last resort: direct call (works when the browser allows it).
  const res = await fetch(target, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: params.toString(),
  });
  const data = safeJson(await res.text()) as { access_token?: string; error_description?: string };
  if (data?.access_token) return data.access_token;
  throw new GhError(
    data?.error_description ||
      "Token exchange blocked by browser CORS. Add a token-exchange proxy in Settings, or paste the code's token manually.",
    res.status
  );
}

/** (4) Device flow — step 1: request a user code. */
export async function deviceRequest(clientId: string, proxy: string) {
  const body = new URLSearchParams({
    client_id: clientId,
    scope: "repo read:org notifications workflow user",
  }).toString();
  const target = "https://github.com/login/device/code";
  const doFetch = () =>
    proxy
      ? fetch(proxyReplace(proxy, target), {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
          body,
        })
      : fetch(target, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
          body,
        });
  const res = await doFetch();
  const data = safeJson(await res.text()) as {
    device_code: string;
    user_code: string;
    verification_uri: string;
    expires_in: number;
    interval: number;
    error?: string;
  };
  if (data.error || !data.device_code) {
    throw new GhError(
      data.error === "unsupported_response_type"
        ? "This OAuth app does not have Device Flow enabled."
        : "Could not start the device flow" + (data.error ? `: ${data.error}` : ". Configure a proxy in Settings."),
      res.status
    );
  }
  return data;
}

/** (4) Device flow — step 2: poll until the user approves. */
export async function devicePoll(clientId: string, deviceCode: string, proxy: string): Promise<string> {
  const body = new URLSearchParams({
    client_id: clientId,
    device_code: deviceCode,
    grant_type: "urn:ietf:params:oauth:grant-type:device_code",
  }).toString();
  const target = "https://github.com/login/oauth/access_token";
  const res = await fetch(proxy ? proxyReplace(proxy, target) : target, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
  });
  const data = safeJson(await res.text()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
    interval?: number;
  };
  if (data.access_token) return data.access_token;
  if (data.error === "authorization_pending" || data.error === "slow_down") {
    throw new GhError(data.error, 428);
  }
  throw new GhError(data.error_description || data.error || "Device authorization failed", res.status);
}

export function proxyReplace(proxy: string, target: string) {
  if (!proxy) return target;
  if (proxy.includes("{url}")) return proxy.replace("{url}", encodeURIComponent(target));
  return proxy.replace(/\/$/, "") + "/?url=" + encodeURIComponent(target);
}

export async function validateToken(t: string) {
  const res = await fetch(API + "/user", {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      Authorization: `Bearer ${t}`,
    },
    cache: "no-store",
  });
  const data = safeJson(await res.text()) as import("./store").GhUser & { message?: string };
  if (!res.ok) throw new GhError(data.message || "Invalid token", res.status);
  return data;
}

/* ------------------------------ misc helpers ------------------------------ */

export function relativeTime(iso: string, locale: "ar" | "en" = "en"): string {
  const d = new Date(iso).getTime();
  const diff = Math.round((Date.now() - d) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["second", 60],
    ["minute", 60],
    ["hour", 24],
    ["day", 7],
    ["week", 4.35],
    ["month", 12],
    ["year", Number.POSITIVE_INFINITY],
  ];
  let value = diff;
  for (const [unit, step] of units) {
    if (Math.abs(value) < step) {
      return new Intl.RelativeTimeFormat(locale === "ar" ? "ar" : "en", { numeric: "auto" }).format(-Math.round(value), unit);
    }
    value /= step;
  }
  return iso.slice(0, 10);
}

export function formatDate(iso: string, locale: "ar" | "en" = "en") {
  return new Date(iso).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
