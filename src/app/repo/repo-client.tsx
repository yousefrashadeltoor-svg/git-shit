"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import {
  Star,
  GitFork,
  GitBranch,
  Plus,
  Upload,
  FolderPlus,
  FilePlus2,
  Pencil,
  Trash2,
  Move,
  Download,
  Archive,
  Eye,
  History,
  CircleDot,
  GitPullRequest,
  Settings2,
  Code2,
  ChevronRight,
  Loader2,
  FileArchive,
  Search,
} from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Button, Card, EmptyState, Field, Modal, Spinner, inputCls } from "@/components/ui";
import { FileIcon } from "@/components/FileIcon";
import { FilePreview } from "@/components/Preview";
import { CodeEditor } from "@/components/CodeEditor";
import {
  getRepo,
  listBranches,
  getTree,
  getReadme,
  getFile,
  listCommits,
  listIssues,
  listPulls,
  commitFiles,
  starRepo,
  unstarRepo,
  isStarred,
  forkRepo,
  updateRepo,
  deleteRepo,
  decodeB64,
  bytesToB64,
  relativeTime,
  formatDate,
  type Repo,
  type GhTreeEntry,
  type GhCommit,
  type GhIssue,
} from "@/lib/github";
import {
  baseName,
  dirName,
  fileMeta,
  formatBytes,
  fromDataTransfer,
  fromInputFiles,
  unzipToFiles,
  joinPath,
  isProbablyBinaryName,
  fileToBytes,
  fileToText,
} from "@/lib/files";

type Tab = "code" | "issues" | "pulls" | "commits" | "settings";
type TreeEntry = GhTreeEntry & { name: string };

export function RepoClient() {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const toast = useApp((s) => s.toast);
  const token = useApp((s) => s.token);
  const router = useRouter();
  const params = useSearchParams();

  const fullName = params.get("repo") || "";
  const owner = fullName.split("/")[0] || "";
  const name = fullName.split("/")[1] || "";
  const path = params.get("path") || "";
  const tab = (params.get("tab") as Tab) || "code";
  const refName = params.get("ref") || "";

  const [repo, setRepo] = useState<Repo | null>(null);
  const [branches, setBranches] = useState<{ name: string; commit: { sha: string } }[]>([]);
  const [currentRef, setCurrentRef] = useState("");
  const [tree, setTree] = useState<GhTreeEntry[]>([]);
  const [readme, setReadme] = useState<string>("");
  const [file, setFile] = useState<{ name: string; path: string; text?: string; url?: string; size: number; sha: string; download_url: string | null; html_url: string } | null>(null);
  const [commits, setCommits] = useState<GhCommit[]>([]);
  const [issues, setIssues] = useState<GhIssue[]>([]);
  const [pulls, setPulls] = useState<GhIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [starred, setStarred] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  // modals
  const [createKind, setCreateKind] = useState<"file" | "folder" | null>(null);
  const [newPath, setNewPath] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [renaming, setRenaming] = useState<TreeEntry | null>(null);
  const [renameTo, setRenameTo] = useState("");
  const [deleting, setDeleting] = useState<TreeEntry | null>(null);
  const [settings, setSettings] = useState({ description: "", private: false, archived: false, default_branch: "main" });

  const query = useCallback(
    (next: Record<string, string | null>) => {
      const p = new URLSearchParams(params.toString());
      Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      router.push(`/repo?repo=${owner}/${name}&${p.toString()}`);
    },
    [params, router, owner, name]
  );

  /* ------------------------------ data loading ------------------------------ */
  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await getRepo(owner, name);
      setRepo(r);
      setSettings({
        description: r.description || "",
        private: r.private,
        archived: r.archived,
        default_branch: r.default_branch,
      });
      const br = await listBranches(owner, name);
      setBranches(br);
      const ref = refName || r.default_branch;
      setCurrentRef(ref);
      const tr = await getTree(owner, name, ref, true);
      setTree(tr.tree.filter((e) => e.type === "blob" || e.type === "tree"));
      if (token) isStarred(owner, name).then(setStarred).catch(() => setStarred(false));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [owner, name, refName, token]);

  useEffect(() => {
    if (!token) {
      router.push("/connect");
      return;
    }
    load();
  }, [load, token, router]);

  useEffect(() => {
    if (!repo) return;
    const ref = refName || repo.default_branch;
    getReadme(owner, name, ref)
      .then((r) => setReadme(r.content ? decodeB64(r.content) : ""))
      .catch(() => setReadme(""));
  }, [repo, owner, name, refName]);

  useEffect(() => {
    if (tab !== "commits" || !repo) return;
    listCommits(owner, name, currentRef, path || undefined).then(setCommits).catch(() => setCommits([]));
  }, [tab, repo, owner, name, currentRef, path]);

  useEffect(() => {
    if (!repo) return;
    if (tab === "issues") listIssues(owner, name, "open").then(setIssues).catch(() => setIssues([]));
    if (tab === "pulls") listPulls(owner, name, "open").then(setPulls).catch(() => setPulls([]));
  }, [tab, repo, owner, name]);

  useEffect(() => {
    if (!path) {
      setFile(null);
      return;
    }
    getFile(owner, name, path, currentRef)
      .then(async (c) => {
        const meta = fileMeta(c.name);
        if (meta.kind === "image" || meta.kind === "video" || meta.kind === "audio" || meta.kind === "pdf") {
          setFile({ name: c.name, path: c.path, url: c.download_url || undefined, size: c.size, sha: c.sha, download_url: c.download_url, html_url: c.html_url });
        } else if (c.content) {
          setFile({ name: c.name, path: c.path, text: decodeB64(c.content), size: c.size, sha: c.sha, download_url: c.download_url, html_url: c.html_url });
        } else {
          const res = await fetch(c.url, { headers: { Accept: "application/vnd.github.raw+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
          const text = await res.text();
          setFile({ name: c.name, path: c.path, text, size: c.size, sha: c.sha, download_url: c.download_url, html_url: c.html_url });
        }
      })
      .catch((e) => {
        setFile(null);
        toast((e as Error).message, "err");
      });
  }, [path, owner, name, currentRef, token, toast]);

  /* -------------------------------- derived -------------------------------- */
  const dir = path && file ? dirName(path) : path;
  const entries = useMemo<TreeEntry[]>(() => {
    const prefix = dir ? dir + "/" : "";
    return tree
      .filter((e) => e.path.startsWith(prefix) && !e.path.slice(prefix.length).includes("/"))
      .map((e) => ({ ...e, name: e.path.slice(prefix.length) }))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "tree" ? -1 : 1));
  }, [tree, dir]);

  const latest = commits[0];

  /* -------------------------------- actions -------------------------------- */

  async function doCommit(
    message: string,
    files: { path: string; text?: string; base64?: string; del?: boolean }[]
  ) {
    setBusy(true);
    try {
      await commitFiles(owner, name, currentRef, message, files as never);
      toast("Committed: " + message);
      await load();
      return true;
    } catch (e) {
      toast((e as Error).message, "err");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(dropped: { path: string; file: File }[]) {
    const prefix = dir ? dir + "/" : "";
    const files: { path: string; text?: string; base64?: string }[] = [];
    for (const d of dropped) {
      const target = joinPath(prefix, d.file.size >= 0 ? d.path : baseName(d.path));
      if (isProbablyBinaryName(d.path) || d.file.size > 1_500_000) {
        files.push({ path: target, base64: bytesToB64(await fileToBytes(d.file)) });
      } else {
        files.push({ path: target, text: await fileToText(d.file) });
      }
    }
    const ok = await doCommit(`Upload ${files.length} file${files.length > 1 ? "s" : ""}`, files);
    if (ok && path) query({ path: null });
  }

  async function handleUnzip(input: HTMLInputElement) {
    const f = input.files?.[0];
    if (!f) return;
    setBusy(true);
    try {
      const entries = await unzipToFiles(new Uint8Array(await f.arrayBuffer()), dir || "");
      await handleUpload(entries);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  async function saveEdit() {
    if (!editing) return;
    const ok = await doCommit(`Update ${editing}`, [{ path: editing, text: editValue }]);
    if (ok) setEditing(null);
  }

  async function doRename() {
    if (!renaming) return;
    const target = renameTo.trim();
    if (!target || target === renaming.path) {
      setRenaming(null);
      return;
    }
    const meta = fileMeta(renaming.name);
    let payload: { path: string; text?: string; base64?: string } = { path: target, text: "" };
    if (renaming.type === "blob") {
      const c = await getFile(owner, name, renaming.path, currentRef);
      if (meta.editable && c.content) payload = { path: target, text: decodeB64(c.content) };
      else payload = { path: target, base64: (c.content || "").replace(/\n/g, "") };
    }
    const ok = await doCommit(`${renaming.type === "tree" ? "Move" : "Rename"} ${renaming.path} to ${target}`, [
      { path: renaming.path, del: true },
      payload,
    ]);
    if (ok) {
      setRenaming(null);
      if (path) query({ path: target });
    }
  }

  async function doDelete() {
    if (!deleting) return;
    const ok = await doCommit(`Delete ${deleting.path}`, [{ path: deleting.path, del: true }]);
    if (ok) {
      setDeleting(null);
      if (path) query({ path: null });
    }
  }

  async function saveSettings() {
    try {
      const r = await updateRepo(owner, name, {
        description: settings.description,
        private: settings.private,
        archived: settings.archived,
        default_branch: settings.default_branch,
      });
      setRepo(r);
      toast("Repository settings saved");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  /* --------------------------------- render --------------------------------- */

  if (loading) return <Spinner label={t("loading")} />;
  if (err || !repo)
    return (
      <div className="py-16">
        <EmptyState title={t("error")} hint={err || "Repository not found."} action={<Button onClick={load}>{t("retry")}</Button>} />
      </div>
    );

  return (
    <div
      className="py-8"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDragging(false);
        const dropped = await fromDataTransfer(e.dataTransfer);
        if (dropped.length) handleUpload(dropped);
      }}
    >
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-[150] grid place-items-center bg-ink/40 backdrop-blur-sm">
          <div className="rounded-[18px] border-2 border-dashed border-hazard bg-card px-12 py-10 text-center">
            <Upload size={34} className="mx-auto text-hazard" />
            <h3 className="display mt-4 text-[22px]">{t("dropHere")}</h3>
            <p className="mt-2 text-[13px] text-muted">{t("dropSub")}</p>
          </div>
        </div>
      )}

      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <div className="stencil-rule">
            <span className="label text-hazard">
              {repo.owner.login} / {repo.name}
            </span>
          </div>
          <h1 className="display mt-3 flex flex-wrap items-center gap-3 text-[clamp(1.9rem,4.4vw,2.8rem)]">
            {repo.name}
            <Badge tone={repo.private ? "hazard" : "muted"}>{repo.private ? t("private") : t("public")}</Badge>
            {repo.archived && <Badge tone="muted">Archived</Badge>}
          </h1>
          <p className="mt-2 max-w-[64ch] text-[14px] leading-relaxed text-muted">{repo.description || "—"}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={async () => {
              const next = !starred;
              setStarred(next);
              try {
                next ? await starRepo(owner, name) : await unstarRepo(owner, name);
              } catch {
                setStarred(!next);
              }
            }}
            className={clsx(
              "flex h-9 items-center gap-2 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors",
              starred ? "border-hazard bg-hazard text-white" : "border-line-2 hover:border-ink"
            )}
          >
            <Star size={15} fill={starred ? "currentColor" : "none"} /> {t("stars")}
            <span className="tabular">{repo.stargazers_count}</span>
          </button>
          <button
            onClick={async () => {
              try {
                await forkRepo(owner, name);
                toast("Forked to your account");
              } catch (e) {
                toast((e as Error).message, "err");
              }
            }}
            className="flex h-9 items-center gap-2 rounded-[10px] border border-line-2 px-3.5 text-[13px] font-medium transition-colors hover:border-ink"
          >
            <GitFork size={15} /> {t("forks")} <span className="tabular">{repo.forks_count}</span>
          </button>
          <Link href={`/editor?repo=${owner}/${name}`}>
            <Button variant="primary">
              <Code2 size={15} /> {t("editor")}
            </Button>
          </Link>
        </div>
      </div>

      {/* tabs */}
      <div className="mt-7 flex items-center gap-1 overflow-x-auto border-b border-line thin-scroll">
        {(
          [
            { k: "code", label: t("code"), icon: Code2 },
            { k: "issues", label: t("issues"), icon: CircleDot, count: repo.open_issues_count },
            { k: "pulls", label: t("pulls"), icon: GitPullRequest },
            { k: "commits", label: t("commits"), icon: History },
            { k: "settings", label: t("settings"), icon: Settings2 },
          ] as { k: Tab; label: string; icon: typeof Code2; count?: number }[]
        ).map((x) => (
          <button
            key={x.k}
            onClick={() => query({ tab: x.k, path: x.k === "code" ? path : null })}
            className={clsx(
              "relative flex items-center gap-2 whitespace-nowrap px-4 py-3 text-[13.5px] font-medium transition-colors",
              tab === x.k ? "text-ink" : "text-muted hover:text-ink"
            )}
          >
            <x.icon size={15} />
            {x.label}
            {typeof x.count === "number" && <span className="tabular rounded-full bg-paper-2 px-1.5 text-[11px]">{x.count}</span>}
            {tab === x.k && <span className="absolute inset-x-2 bottom-0 h-[2px] bg-hazard" />}
          </button>
        ))}
      </div>

      {/* ------------------------------ code tab ------------------------------ */}
      {tab === "code" && (
        <div className="mt-6">
          {/* toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                value={currentRef}
                onChange={(e) => query({ ref: e.target.value, path: null })}
                className="h-9 appearance-none rounded-[10px] border border-line-2 bg-card py-0 pe-8 ps-9 text-[13px] font-medium"
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              <GitBranch size={14} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
            </div>

            <div className="ms-auto flex flex-wrap items-center gap-2">
              <div className="relative">
                <input
                  type="file"
                  multiple
                  onChange={async (e) => {
                    const files = await fromInputFiles(e.target.files!);
                    if (files.length) handleUpload(files);
                    e.target.value = "";
                  }}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label={t("uploadFiles")}
                />
                <Button variant="outline" size="sm">
                  <Upload size={14} /> {t("uploadFiles")}
                </Button>
              </div>

              <div className="relative">
                <input
                  type="file"
                  // @ts-expect-error -- non-standard but widely supported directory picker
                  webkitdirectory=""
                  onChange={async (e) => {
                    const files = await fromInputFiles(e.target.files!);
                    if (files.length) handleUpload(files);
                    e.target.value = "";
                  }}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label={t("uploadFolder")}
                />
                <Button variant="outline" size="sm">
                  <FolderPlus size={14} /> {t("uploadFolder")}
                </Button>
              </div>

              <div className="relative">
                <input
                  type="file"
                  accept=".zip,.tar,.gz,.tgz"
                  onChange={(e) => handleUnzip(e.target)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label={t("unzip")}
                />
                <Button variant="outline" size="sm">
                  <FileArchive size={14} /> {t("unzip")}
                </Button>
              </div>

              <Button variant="primary" size="sm" onClick={() => setCreateKind("file")}>
                <FilePlus2 size={14} /> {t("newFile")}
              </Button>
              <Button variant="primary" size="sm" onClick={() => setCreateKind("folder")}>
                <Plus size={14} /> {t("newFolder")}
              </Button>
            </div>
          </div>

          {/* breadcrumbs */}
          <div className="mt-5 flex flex-wrap items-center gap-1.5 text-[13px]">
            <button onClick={() => query({ path: null })} className="tabular font-semibold text-tech hover:underline">
              {repo.name}
            </button>
            {dir.split("/").filter(Boolean).map((seg, i, arr) => (
              <span key={i} className="flex items-center gap-1.5">
                <ChevronRight size={13} className="text-muted rtl:rotate-180" />
                <button
                  onClick={() => query({ path: arr.slice(0, i + 1).join("/") })}
                  className={clsx("tabular hover:underline", i === arr.length - 1 ? "text-ink" : "text-tech")}
                >
                  {seg}
                </button>
              </span>
            ))}
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_minmax(300px,400px)]">
            {/* file table */}
            <section>
              <div className="overflow-hidden rounded-[14px] border border-line bg-card">
                <div className="flex items-center gap-3 border-b border-line px-5 py-3">
                  <span className="label text-muted">
                    {entries.length} {t("files")}
                  </span>
                  <span className="ms-auto tabular truncate text-[11.5px] text-muted">
                    {latest ? latest.commit.message.split("\n")[0] : ""} · {latest ? relativeTime(latest.commit.author.date, locale) : ""}
                  </span>
                </div>

                {dir && (
                  <button
                    onClick={() => query({ path: dirName(dir) || null })}
                    className="flex w-full items-center gap-3 border-b border-line px-5 py-2.5 text-[13px] text-muted transition-colors hover:bg-paper-2"
                  >
                    <ChevronRight size={14} className="rotate-180 rtl:rotate-0" /> ..
                  </button>
                )}

                {entries.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <p className="display text-[18px]">{t("emptyFiles")}</p>
                    <p className="mt-2 text-[13px] text-muted">{t("dropHere")}</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <tbody>
                      {entries.map((e, i) => (
                        <tr
                          key={e.path}
                          className="group border-b border-line last:border-b-0 transition-colors hover:bg-paper-2/60"
                          style={{ animationDelay: `${Math.min(i * 18, 260)}ms` }}
                        >
                          <td className="w-[52%] px-5 py-2.5">
                            <button
                              onClick={() =>
                                e.type === "tree" ? query({ path: e.path }) : query({ path: e.path })
                              }
                              className="flex items-center gap-2.5 text-[13.5px] font-medium text-ink hover:text-tech"
                            >
                              <FileIcon name={e.name} size={17} folder={e.type === "tree"} />
                              <span className="truncate">{e.name}</span>
                            </button>
                          </td>
                          <td className="hidden px-3 py-2.5 text-[12px] text-muted sm:table-cell">
                            <span className="tabular truncate">{e.size ? formatBytes(e.size) : "—"}</span>
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                              {e.type === "blob" && fileMeta(e.name).editable && (
                                <button
                                  title={t("edit")}
                                  onClick={async () => {
                                    const c = await getFile(owner, name, e.path, currentRef);
                                    setEditValue(c.content ? decodeB64(c.content) : "");
                                    setEditing(e.path);
                                  }}
                                  className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-paper-2 hover:text-ink"
                                >
                                  <Pencil size={13} />
                                </button>
                              )}
                              <button
                                title={t("rename")}
                                onClick={() => {
                                  setRenaming(e);
                                  setRenameTo(e.path);
                                }}
                                className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-paper-2 hover:text-ink"
                              >
                                <Move size={13} />
                              </button>
                              <button
                                title={t("delete")}
                                onClick={() => setDeleting(e)}
                                className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-hazard hover:text-white"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* file viewer */}
              {path && file && (
                <div className="mt-6">
                  <FilePreview
                    file={{
                      name: file.name,
                      path: file.path,
                      text: file.text,
                      url: file.url,
                      htmlUrl: file.html_url,
                      downloadUrl: file.download_url || file.url,
                      size: file.size,
                      sha: file.sha,
                    }}
                  />
                  {fileMeta(file.name).editable && (
                    <div className="mt-3 flex justify-end">
                      <Button
                        variant="dark"
                        onClick={() => {
                          setEditValue(file.text || "");
                          setEditing(file.path);
                        }}
                      >
                        <Pencil size={15} /> {t("edit")}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* readme + meta */}
            <aside className="space-y-6">
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-5 py-3">
                  <FileIcon name="README.md" size={16} />
                  <span className="label text-muted">{t("readme")}</span>
                  <span className="ms-auto tabular text-[11px] text-muted">{currentRef}</span>
                </div>
                {readme ? (
                  <div className="max-h-[560px] overflow-auto thin-scroll px-5 py-4 text-[13px] leading-[1.8]">
                    <FilePreview
                      file={{ name: "README.md", path: "README.md", text: readme, size: readme.length, sha: "0000000" }}
                    />
                  </div>
                ) : (
                  <p className="px-5 py-6 text-[13px] text-muted">No README in this branch.</p>
                )}
              </Card>

              <Card className="p-5">
                <div className="stencil-rule">
                  <span className="label text-muted">{t("about")}</span>
                </div>
                <div className="mt-4 space-y-3 text-[13px]">
                  {repo.language && (
                    <div className="flex items-center gap-2">
                      <span className="label text-muted">{t("language")}</span>
                      <span className="ms-auto">{repo.language}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="label text-muted">{t("license")}</span>
                    <span className="ms-auto">{repo.license?.name || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="label text-muted">{t("created")}</span>
                    <span className="ms-auto tabular">{formatDate(repo.created_at, locale)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="label text-muted">{t("updated")}</span>
                    <span className="ms-auto tabular">{relativeTime(repo.pushed_at, locale)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="label text-muted">{t("size")}</span>
                    <span className="ms-auto tabular">{formatBytes(repo.size * 1024)}</span>
                  </div>
                </div>
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 flex items-center justify-center gap-2 rounded-[10px] border border-line-2 py-2.5 text-[12.5px] font-medium transition-colors hover:border-ink"
                >
                  {t("viewOnGithub")} <Download size={13} />
                </a>
              </Card>
            </aside>
          </div>
        </div>
      )}

      {/* ------------------------------ issues ------------------------------ */}
      {tab === "issues" && (
        <div className="mt-6 overflow-hidden rounded-[14px] border border-line bg-card">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3">
            <Search size={15} className="text-muted" />
            <input placeholder={t("search")} className="flex-1 bg-transparent text-[13px] outline-none" />
            <Button variant="primary" size="sm">
              <Plus size={14} /> {t("issues")}
            </Button>
          </div>
          {issues.length === 0 ? (
            <EmptyState image={false} title="No open issues" hint="Issues track ideas, bugs and feature requests." />
          ) : (
            issues.map((i) => (
              <a
                key={i.id}
                href={i.html_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 border-b border-line px-5 py-4 last:border-b-0 transition-colors hover:bg-paper-2/60"
              >
                <CircleDot size={16} className="mt-0.5 text-mint" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{i.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                    #{i.number} · {relativeTime(i.created_at, locale)} · {i.user.login}
                    {i.labels.map((l) => (
                      <span
                        key={l.id}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ backgroundColor: `#${l.color}22`, color: `#${l.color}` }}
                      >
                        {l.name}
                      </span>
                    ))}
                  </p>
                </div>
                <span className="tabular text-[11.5px] text-muted">{i.comments}</span>
              </a>
            ))
          )}
        </div>
      )}

      {/* ------------------------------ pulls ------------------------------ */}
      {tab === "pulls" && (
        <div className="mt-6 overflow-hidden rounded-[14px] border border-line bg-card">
          {pulls.length === 0 ? (
            <EmptyState image={false} title="No open pull requests" hint="Propose changes by opening a pull request." />
          ) : (
            pulls.map((p) => (
              <a
                key={p.id}
                href={p.html_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 border-b border-line px-5 py-4 last:border-b-0 transition-colors hover:bg-paper-2/60"
              >
                <GitPullRequest size={16} className="mt-0.5 text-mint" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{p.title}</p>
                  <p className="mt-1 text-[11.5px] text-muted">
                    #{p.number} · {relativeTime(p.created_at, locale)} · {p.user.login}
                  </p>
                </div>
              </a>
            ))
          )}
        </div>
      )}

      {/* ------------------------------ commits ------------------------------ */}
      {tab === "commits" && (
        <div className="mt-6 overflow-hidden rounded-[14px] border border-line bg-card">
          {commits.map((c) => (
            <a
              key={c.sha}
              href={c.html_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-start gap-3 border-b border-line px-5 py-4 last:border-b-0 transition-colors hover:bg-paper-2/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.author?.avatar_url} alt="" className="h-8 w-8 rounded-full border border-line" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{c.commit.message.split("\n")[0]}</p>
                <p className="mt-1 text-[11.5px] text-muted">
                  {c.commit.author.name} · {relativeTime(c.commit.author.date, locale)}
                </p>
              </div>
              <span className="tabular rounded-md bg-paper-2 px-2 py-1 text-[11px] text-muted">{c.sha.slice(0, 7)}</span>
            </a>
          ))}
        </div>
      )}

      {/* ------------------------------ settings ------------------------------ */}
      {tab === "settings" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <Card className="p-6">
            <h2 className="display text-[20px]">{t("settings")}</h2>
            <Field label={t("description")} className="mt-5">
              <input
                value={settings.description}
                onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label={t("defaultBranch")} className="mt-5">
              <select
                value={settings.default_branch}
                onChange={(e) => setSettings({ ...settings, default_branch: e.target.value })}
                className={inputCls}
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={() => setSettings({ ...settings, private: !settings.private })}
                className="flex items-center gap-2 rounded-[10px] border border-line-2 px-4 py-2.5 text-[13px]"
              >
                <span className={clsx("h-2.5 w-2.5 rounded-full", settings.private ? "bg-hazard" : "bg-mint")} />
                {settings.private ? t("private") : t("public")}
              </button>
              <button
                onClick={() => setSettings({ ...settings, archived: !settings.archived })}
                className="flex items-center gap-2 rounded-[10px] border border-line-2 px-4 py-2.5 text-[13px]"
              >
                <Archive size={14} /> {settings.archived ? "Archived" : "Active"}
              </button>
            </div>
            <div className="mt-6">
              <Button variant="primary" onClick={saveSettings}>
                {t("save")}
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="stencil-rule">
              <span className="label text-hazard">{t("danger")}</span>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              Deleting a repository removes every commit, branch and issue. Type the full name to confirm.
            </p>
            <Button
              variant="danger"
              className="mt-4 w-full"
              onClick={async () => {
                if (!confirm(`Delete ${owner}/${name}? This cannot be undone.`)) return;
                try {
                  await deleteRepo(owner, name);
                  toast("Repository deleted");
                  router.push("/repositories");
                } catch (e) {
                  toast((e as Error).message, "err");
                }
              }}
            >
              <Trash2 size={15} /> {t("delete")} {t("repos")}
            </Button>
          </Card>
        </div>
      )}

      {/* ------------------------------ modals ------------------------------ */}
      <Modal
        open={!!createKind}
        onClose={() => setCreateKind(null)}
        title={createKind === "folder" ? t("newFolder") : t("newFile")}
      >
        <Field
          label={t("name")}
          hint={createKind === "folder" ? "A folder is created with a .gitkeep file inside it." : "Path relative to the current folder"}
        >
          <input
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder={createKind === "folder" ? "src/components" : "src/index.ts"}
            className={inputCls}
            autoFocus
          />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCreateKind(null)}>
            {t("cancel")}
          </Button>
          <Button
            variant="primary"
            loading={busy}
            disabled={!newPath.trim()}
            onClick={async () => {
              const target = joinPath(dir, newPath.trim());
              const ok =
                createKind === "folder"
                  ? await doCommit(`Create folder ${target}`, [{ path: joinPath(target, ".gitkeep"), text: "" }])
                  : await doCommit(`Create ${target}`, [{ path: target, text: "" }]);
              if (ok) {
                setCreateKind(null);
                setNewPath("");
              }
            }}
          >
            {t("create")}
          </Button>
        </div>
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `Edit ${baseName(editing)}` : ""} width="max-w-4xl">
        <div className="h-[52vh] overflow-hidden rounded-[10px] border border-line">
          <CodeEditor value={editValue} onChange={setEditValue} fileName={editing || "file.txt"} height="100%" />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="tabular text-[11px] text-muted">
            {editValue.split("\n").length} {t("lines")} · {formatBytes(new Blob([editValue]).size)}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {t("cancel")}
            </Button>
            <Button variant="primary" loading={busy} onClick={saveEdit}>
              <Pencil size={14} /> {t("commitChanges")}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!renaming} onClose={() => setRenaming(null)} title={t("rename")}>
        <Field label="New path" hint="Change the name, the extension, or move it to another folder.">
          <input value={renameTo} onChange={(e) => setRenameTo(e.target.value)} className={inputCls} autoFocus />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRenaming(null)}>
            {t("cancel")}
          </Button>
          <Button variant="primary" loading={busy} onClick={doRename}>
            {t("save")}
          </Button>
        </div>
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t("delete")}>
        <p className="text-[14px] leading-relaxed text-ink-2">
          Delete <strong className="tabular">{deleting?.path}</strong>? This is committed to{" "}
          <strong className="tabular">{currentRef}</strong> and cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            {t("cancel")}
          </Button>
          <Button variant="primary" loading={busy} onClick={doDelete}>
            <Trash2 size={15} /> {t("delete")}
          </Button>
        </div>
      </Modal>

      {busy && (
        <div className="fixed bottom-24 start-5 z-[120] flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[12px] text-paper shadow-lg">
          <Loader2 size={14} className="animate-spin" /> {t("loading")}
        </div>
      )}

      <Link href="/repositories" className="mt-10 inline-flex items-center gap-2 text-[13px] text-muted hover:text-ink">
        <Eye size={14} /> {t("back")} — {t("repos")}
      </Link>
    </div>
  );
}
