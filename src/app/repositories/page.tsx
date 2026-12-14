"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import {
  Search,
  Star,
  GitFork,
  Lock,
  Archive,
  ArchiveRestore,
  Trash2,
  Plus,
  FolderGit2,
  Clock,
} from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Button, Card, EmptyState, Spinner, inputCls, Modal, Field } from "@/components/ui";
import { FileIcon, LangDot } from "@/components/FileIcon";
import { listRepos, updateRepo, deleteRepo, starRepo, unstarRepo, relativeTime, type Repo } from "@/lib/github";
import { langColor } from "@/lib/files";

type Filter = "all" | "owner" | "public" | "private" | "member";
type Sort = "pushed" | "updated" | "created" | "full_name";

export default function RepositoriesPage() {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const toast = useApp((s) => s.toast);
  const token = useApp((s) => s.token);
  const router = useRouter();

  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("pushed");
  const [q, setQ] = useState("");
  const [lang, setLang] = useState<string>("all");
  const [starred, setStarred] = useState<Record<string, boolean>>({});
  const [toDelete, setToDelete] = useState<Repo | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      router.push("/connect");
      return;
    }
    setRepos(null);
    listRepos({ type: filter, sort: sort === "full_name" ? "full_name" : sort, per_page: 100 })
      .then(setRepos)
      .catch(() => setRepos([]));
  }, [filter, sort, token, router]);

  const languages = useMemo(() => {
    const set = new Map<string, number>();
    (repos || []).forEach((r) => r.language && set.set(r.language, (set.get(r.language) || 0) + 1));
    return [...set.entries()].sort((a, b) => b[1] - a[1]);
  }, [repos]);

  const visible = useMemo(() => {
    let list = repos || [];
    if (lang !== "all") list = list.filter((r) => r.language === lang);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter(
        (r) => r.name.toLowerCase().includes(s) || (r.description || "").toLowerCase().includes(s) || r.full_name.toLowerCase().includes(s)
      );
    }
    return list;
  }, [repos, q, lang]);

  async function toggleStar(r: Repo) {
    const next = !starred[r.full_name];
    setStarred((s) => ({ ...s, [r.full_name]: next }));
    try {
      if (next) await starRepo(r.owner.login, r.name);
      else await unstarRepo(r.owner.login, r.name);
      setRepos((rs) =>
        (rs || []).map((x) => (x.id === r.id ? { ...x, stargazers_count: x.stargazers_count + (next ? 1 : -1) } : x))
      );
    } catch {
      setStarred((s) => ({ ...s, [r.full_name]: !next }));
      toast("Could not update star", "err");
    }
  }

  async function toggleArchive(r: Repo) {
    try {
      await updateRepo(r.owner.login, r.name, { archived: !r.archived });
      setRepos((rs) => (rs || []).map((x) => (x.id === r.id ? { ...x, archived: !r.archived } : x)));
      toast(r.archived ? "Repository unarchived" : "Repository archived");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  async function doDelete() {
    if (!toDelete) return;
    setBusy(true);
    try {
      await deleteRepo(toDelete.owner.login, toDelete.name);
      setRepos((rs) => (rs || []).filter((x) => x.id !== toDelete.id));
      toast(`${toDelete.name} deleted`);
      setToDelete(null);
      setConfirmName("");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="stencil-rule">
            <span className="label text-hazard">Repositories</span>
          </div>
          <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.2rem)]">{t("repos")}</h1>
        </div>
        <Link href="/new">
          <Button variant="primary">
            <Plus size={16} /> {t("newRepo")}
          </Button>
        </Link>
      </div>

      {/* controls */}
      <div className="mt-8 grid gap-3 lg:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className={clsx(inputCls, "ps-10")}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "owner", "public", "private", "member"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx(
                "label rounded-full border px-3.5 py-2.5 transition-colors",
                filter === f ? "border-ink bg-ink text-paper" : "border-line-2 text-muted hover:border-ink hover:text-ink"
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={clsx(inputCls, "lg:w-52")}>
          <option value="pushed">{t("lastUpdated")}</option>
          <option value="updated">{t("updated")}</option>
          <option value="created">{t("created")}</option>
          <option value="full_name">{t("nameAsc")}</option>
        </select>
      </div>

      {languages.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setLang("all")}
            className={clsx(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-colors",
              lang === "all" ? "border-hazard text-hazard" : "border-line text-muted hover:border-ink"
            )}
          >
            {t("all")}
          </button>
          {languages.map(([name, count]) => (
            <button
              key={name}
              onClick={() => setLang(name)}
              className={clsx(
                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-colors",
                lang === name ? "border-hazard text-hazard" : "border-line text-muted hover:border-ink"
              )}
            >
              <LangDot color={langColor[name] || "#7A7167"} size={9} />
              {name}
              <span className="tabular opacity-60">{count}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-6">
        {!repos ? (
          <Spinner label={t("loading")} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={t("noRepos")}
            hint={t("noReposHint")}
            action={
              <Link href="/new">
                <Button variant="primary">{t("newRepo")}</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((r) => (
              <Card key={r.id} className="group flex flex-col p-5 transition-colors hover:border-line-2">
                <div className="flex items-start gap-3">
                  <FolderGit2 size={18} className="mt-0.5 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/repo?repo=${r.full_name}`}
                      className="block truncate text-[15px] font-semibold text-tech hover:underline"
                    >
                      {r.name}
                    </Link>
                    <p className="tabular truncate text-[11px] text-muted">{r.owner.login}</p>
                  </div>
                  {r.private && (
                    <span className="flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[10px] text-muted">
                      <Lock size={10} /> {t("private")}
                    </span>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 min-h-[38px] text-[13px] leading-relaxed text-muted">
                  {r.description || "—"}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-muted">
                  {r.language && (
                    <span className="flex items-center gap-1.5">
                      <LangDot color={langColor[r.language] || "#7A7167"} size={10} />
                      {r.language}
                    </span>
                  )}
                  <button onClick={() => toggleStar(r)} className="flex items-center gap-1.5 transition-colors hover:text-hazard">
                    <Star size={13} fill={starred[r.full_name] ? "currentColor" : "none"} />
                    <span className="tabular">{r.stargazers_count}</span>
                  </button>
                  <span className="flex items-center gap-1.5">
                    <GitFork size={13} /> <span className="tabular">{r.forks_count}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock size={13} /> {relativeTime(r.pushed_at, locale)}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button
                    onClick={() => toggleArchive(r)}
                    title={r.archived ? "Unarchive" : "Archive"}
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-paper-2 hover:text-ink"
                  >
                    {r.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  </button>
                  <button
                    onClick={() => setToDelete(r)}
                    title={t("delete")}
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-hazard hover:text-white"
                  >
                    <Trash2 size={15} />
                  </button>
                  <Link
                    href={`/editor?repo=${r.full_name}`}
                    className="ms-auto flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-[11.5px] font-medium transition-colors hover:border-ink"
                  >
                    <FileIcon name="x.ts" size={12} />
                    {t("editor")}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete repository">
        <p className="text-[14px] leading-relaxed text-ink-2">
          This permanently deletes <strong className="tabular">{toDelete?.full_name}</strong> — every branch, issue and
          commit. This cannot be undone.
        </p>
        <Field label={`Type ${toDelete?.full_name} to confirm`} className="mt-4">
          <input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} className={inputCls} />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setToDelete(null)}>
            {t("cancel")}
          </Button>
          <Button variant="primary" loading={busy} disabled={confirmName !== toDelete?.full_name} onClick={doDelete}>
            <Trash2 size={15} /> {t("delete")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
