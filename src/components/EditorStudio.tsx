"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import {
  Files,
  Search,
  GitBranch,
  Upload,
  FolderPlus,
  FilePlus2,
  Save,
  Trash2,
  Pencil,
  X,
  PanelLeftClose,
  PanelLeft,
  Package,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Loader2,
  Check,
  Circle,
  Code2,
  ArrowLeft,
} from "lucide-react";
import { useApp, useT, type WorkspaceFile } from "@/lib/store";
import { Badge, Button, Card, Field, Modal, inputCls } from "@/components/ui";
import { FileIcon } from "@/components/FileIcon";
import { CodeEditor } from "@/components/CodeEditor";
import {
  getTree,
  getFile,
  decodeB64,
  bytesToB64,
  commitFiles,
  listRepos,
  listBranches,
  type Repo,
} from "@/lib/github";
import {
  baseName,
  dirName,
  fileMeta,
  formatBytes,
  fromInputFiles,
  fromDataTransfer,
  unzipToFiles,
  zipFiles,
  joinPath,
  isProbablyBinaryName,
  fileToBytes,
  fileToText,
  buildTree,
  flattenVisible,
  type TreeNode,
} from "@/lib/files";

interface EditorFile {
  path: string;
  content: string;
  binary: boolean;
  dataUrl?: string;
  modified: boolean;
  saved?: boolean;
}

export function EditorStudio() {
  const t = useT();
  const toast = useApp((s) => s.toast);
  const token = useApp((s) => s.token);
  const router = useRouter();
  const params = useSearchParams();
  const repoParam = params.get("repo") || "";
  const store = useApp();

  const [files, setFiles] = useState<EditorFile[]>([]);
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [active, setActive] = useState<string>("");
  const [openDirs, setOpenDirs] = useState<Set<string>>(new Set());
  const [railOpen, setRailOpen] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [repoList, setRepoList] = useState<Repo[]>([]);
  const [targetRepo, setTargetRepo] = useState(repoParam);
  const [targetBranch, setTargetBranch] = useState("main");
  const [commitMsg, setCommitMsg] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameTo, setRenameTo] = useState("");
  const [creating, setCreating] = useState<"file" | "folder" | null>(null);
  const [newName, setNewName] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [rail, setRail] = useState<"explorer" | "search" | "commit">("explorer");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const mode: "project" | "repo" = repoParam ? "repo" : "project";

  /* -------------------------------- bootstrap -------------------------------- */
  useEffect(() => {
    if (!token) {
      router.push("/connect");
      return;
    }
    if (mode === "project") {
      const ws = store.workspace.map((f) => ({
        path: f.path,
        content: f.content,
        binary: f.binary,
        dataUrl: f.dataUrl,
        modified: false,
      }));
      setFiles(ws);
      if (ws.length && !active) {
        setActive(ws[0].path);
        setOpenTabs([ws[0].path]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, mode]);

  useEffect(() => {
    if (!token) return;
    listRepos({ per_page: 100, sort: "updated" })
      .then(setRepoList)
      .catch(() => setRepoList([]));
  }, [token]);

  /* ------------------------------- repo loading ------------------------------- */
  const loadRepoTree = useCallback(
    async (fullName: string) => {
      const [o, r] = fullName.split("/");
      if (!o || !r) return;
      setBusy(true);
      try {
        const branches = await listBranches(o, r);
        const br = branches[0]?.name || "main";
        setTargetBranch(br);
        const tree = await getTree(o, r, br, true);
        const blobs = tree.tree.filter((e) => e.type === "blob");
        const loaded: EditorFile[] = [];
        const small = blobs.filter((b) => (b.size ?? 0) < 400_000).slice(0, 120);
        await Promise.all(
          small.map(async (b) => {
            try {
              const c = await getFile(o, r, b.path, br);
              const meta = fileMeta(b.path);
              loaded.push({
                path: b.path,
                content: meta.editable && c.content ? decodeB64(c.content) : "",
                binary: !meta.editable,
                modified: false,
              });
            } catch {
              /* skip unreadable file */
            }
          })
        );
        // empty stubs for large files so the tree still shows them
        blobs
          .filter((b) => (b.size ?? 0) >= 400_000 || loaded.length >= small.length)
          .forEach((b) => {
            if (!loaded.find((l) => l.path === b.path))
              loaded.push({ path: b.path, content: "", binary: true, modified: false });
          });
        loaded.sort((a, b) => a.path.localeCompare(b.path));
        setFiles(loaded);
        if (loaded.length) {
          setActive(loaded[0].path);
          setOpenTabs([loaded[0].path]);
        }
        toast(`Loaded ${loaded.length} files from ${fullName}`);
      } catch (e) {
        toast((e as Error).message, "err");
      } finally {
        setBusy(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (mode === "repo" && repoParam) loadRepoTree(repoParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repoParam]);

  /* --------------------------------- derived --------------------------------- */
  const tree = useMemo<TreeNode[]>(
    () => buildTree(files.map((f) => ({ path: f.path, type: "file" as const, size: f.content.length }))),
    [files]
  );
  const visible = useMemo(() => {
    const rows = flattenVisible(tree, openDirs);
    if (!searchTerm.trim()) return rows;
    const s = searchTerm.toLowerCase();
    return files
      .filter((f) => f.path.toLowerCase().includes(s) || f.content.toLowerCase().includes(s))
      .map((f) => ({
        node: { name: baseName(f.path), path: f.path, type: "file" as const, children: [] },
        depth: 0,
      }));
  }, [tree, openDirs, searchTerm, files]);

  const activeFile = files.find((f) => f.path === active);
  const dirtyCount = files.filter((f) => f.modified).length;

  /* ---------------------------------- edits ---------------------------------- */
  function setContent(path: string, content: string) {
    setFiles((fs) => fs.map((f) => (f.path === path ? { ...f, content, modified: true } : f)));
    if (mode === "project") {
      const f = files.find((x) => x.path === path);
      if (f) store.upsertFile({ path, content, size: content.length, binary: false, modified: true });
    }
  }

  function openFile(path: string) {
    setActive(path);
    setOpenTabs((tabs) => (tabs.includes(path) ? tabs : [...tabs, path]));
  }

  async function addDropped(dropped: { path: string; file: File }[]) {
    const next: EditorFile[] = [];
    for (const d of dropped) {
      const binary = isProbablyBinaryName(d.path);
      if (binary) {
        const bytes = await fileToBytes(d.file);
        const dataUrl = `data:${d.file.type || "application/octet-stream"};base64,${bytesToB64(bytes)}`;
        next.push({ path: d.path, content: "", binary: true, dataUrl, modified: true });
      } else {
        next.push({ path: d.path, content: await fileToText(d.file), binary: false, modified: true });
      }
    }
    setFiles((fs) => {
      const map = new Map(fs.map((f) => [f.path, f]));
      next.forEach((n) => map.set(n.path, n));
      return [...map.values()].sort((a, b) => a.path.localeCompare(b.path));
    });
    if (mode === "project") {
      next.forEach((n) =>
        store.upsertFile({ path: n.path, content: n.content, dataUrl: n.dataUrl, size: n.content.length, binary: n.binary, modified: true })
      );
    }
    const dirs = new Set(openDirs);
    next.forEach((n) => {
      const d = dirName(n.path);
      if (d) dirs.add(d);
    });
    setOpenDirs(dirs);
    if (next.length) openFile(next[0].path);
    toast(`${next.length} file${next.length > 1 ? "s" : ""} added`);
  }

  function removeFile(path: string) {
    setFiles((fs) => fs.filter((f) => f.path !== path && !f.path.startsWith(path + "/")));
    setOpenTabs((tabs) => tabs.filter((x) => x !== path && !x.startsWith(path + "/")));
    if (mode === "project") store.removeFile(path);
    setDeleting(null);
    if (active === path) setActive("");
  }

  function renameFile(from: string, to: string) {
    setFiles((fs) =>
      fs.map((f) => (f.path === from ? { ...f, path: to, modified: true } : f.path.startsWith(from + "/") ? { ...f, path: to + f.path.slice(from.length), modified: true } : f))
    );
    setOpenTabs((tabs) => tabs.map((x) => (x === from ? to : x)));
    if (active === from) setActive(to);
    if (mode === "project") store.moveWorkspace(from, to);
    setRenaming(null);
    toast(`Renamed to ${to}`);
  }

  function createEntry(kind: "file" | "folder") {
    const name = newName.trim();
    if (!name) return;
    const path = kind === "folder" ? joinPath(name, ".gitkeep") : name;
    setFiles((fs) => [...fs, { path, content: "", binary: false, modified: true }].sort((a, b) => a.path.localeCompare(b.path)));
    if (mode === "project") store.upsertFile({ path, content: "", size: 0, binary: false, modified: true });
    if (kind === "file") openFile(path);
    setCreating(null);
    setNewName("");
  }

  /* --------------------------------- saving --------------------------------- */
  async function commitAll() {
    const changed = files.filter((f) => f.modified);
    if (!changed.length) {
      toast("Nothing to commit", "info");
      return;
    }
    if (!targetRepo) {
      toast("Select a repository first", "err");
      return;
    }
    const [o, r] = targetRepo.split("/");
    setBusy(true);
    try {
      const payload = [];
      for (const f of changed) {
        if (f.binary && f.dataUrl) {
          payload.push({ path: f.path, base64: f.dataUrl.split(",")[1] });
        } else if (f.binary) {
          payload.push({ path: f.path, base64: "" });
        } else {
          payload.push({ path: f.path, text: f.content });
        }
      }
      await commitFiles(o, r, targetBranch, commitMsg.trim() || `Update ${changed.length} file(s)`, payload as never);
      setFiles((fs) => fs.map((f) => (f.modified ? { ...f, modified: false, saved: true } : f)));
      setCommitMsg("");
      toast(`Committed ${changed.length} file(s) to ${targetRepo}`);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  async function saveProject() {
    files.forEach((f) =>
      store.upsertFile({ path: f.path, content: f.content, dataUrl: f.dataUrl, size: f.content.length, binary: f.binary, modified: f.modified })
    );
    setFiles((fs) => fs.map((f) => ({ ...f, modified: false, saved: true })));
    toast("Project saved locally");
  }

  async function exportZip() {
    const payload: { path: string; bytes: Uint8Array }[] = [];
    for (const f of files) {
      if (f.binary && f.dataUrl) {
        const bytes = Uint8Array.from(atob(f.dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
        payload.push({ path: f.path, bytes });
      } else {
        payload.push({ path: f.path, bytes: new TextEncoder().encode(f.content) });
      }
    }
    await zipFiles(payload, `${store.workspaceName || "project"}.zip`);
    toast("ZIP exported");
  }

  /* ---------------------------------- render ---------------------------------- */
  return (
    <div
      className="py-6"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDragging(false);
        const dropped = await fromDataTransfer(e.dataTransfer);
        if (dropped.length) addDropped(dropped);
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

      {/* editor chrome */}
      <div className="overflow-hidden rounded-[18px] border border-line bg-graphite shadow-[0_30px_70px_-40px_rgba(20,18,15,0.8)]">
        {/* title bar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-graphite-line bg-graphite-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="ms-2 flex items-center gap-2">
            <Badge tone={mode === "repo" ? "hazard" : "muted"}>{mode === "repo" ? t("repoEditor") : t("projectEditor")}</Badge>
            <span className="tabular truncate text-[12.5px] text-graphite-text">
              {mode === "repo" ? repoParam : store.workspaceName}
            </span>
          </div>

          <div className="ms-auto flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-graphite-text transition-colors hover:bg-graphite-3"
            >
              <Upload size={13} /> {t("uploadFiles")}
            </button>
            <button
              onClick={() => folderInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-graphite-text transition-colors hover:bg-graphite-3"
            >
              <FolderPlus size={13} /> {t("uploadFolder")}
            </button>
            <button
              onClick={() => zipInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-graphite-text transition-colors hover:bg-graphite-3"
            >
              <Package size={13} /> {t("unzip")}
            </button>
            <button
              onClick={exportZip}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-graphite-text transition-colors hover:bg-graphite-3"
            >
              <Package size={13} /> {t("exportZip")}
            </button>
            <button
              onClick={mode === "repo" ? commitAll : saveProject}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg bg-hazard-2 px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#b72e0c] disabled:opacity-50"
            >
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              {mode === "repo" ? t("commitChanges") : t("save")}
              {dirtyCount > 0 && <span className="tabular rounded-full bg-white/25 px-1.5 text-[10px]">{dirtyCount}</span>}
            </button>
          </div>
        </div>

        <div className="flex min-h-[560px]">
          {/* activity rail */}
          <div className="flex w-[52px] shrink-0 flex-col items-center gap-1 border-e border-graphite-line bg-graphite-2 py-3">
            {[
              { k: "explorer" as const, icon: Files, title: "Explorer" },
              { k: "search" as const, icon: Search, title: t("search") },
              { k: "commit" as const, icon: GitBranch, title: t("commitChanges") },
            ].map((r) => (
              <button
                key={r.k}
                title={r.title}
                onClick={() => {
                  setRail(r.k);
                  setRailOpen(true);
                }}
                className={clsx(
                  "grid h-10 w-10 place-items-center rounded-[10px] transition-colors",
                  rail === r.k ? "bg-graphite-3 text-hazard" : "text-graphite-text/60 hover:text-graphite-text"
                )}
              >
                <r.icon size={18} />
              </button>
            ))}
            <button
              title="Toggle sidebar"
              onClick={() => setRailOpen((v) => !v)}
              className="mt-auto grid h-10 w-10 place-items-center rounded-[10px] text-graphite-text/60 transition-colors hover:text-graphite-text"
            >
              {railOpen ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
            </button>
          </div>

          {/* side panel */}
          {railOpen && (
            <aside className="w-[248px] shrink-0 border-e border-graphite-line bg-graphite-2">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="label text-graphite-text/60">
                  {rail === "explorer" ? t("workspace") : rail === "search" ? t("search") : t("commitChanges")}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    title={t("newFile")}
                    onClick={() => setCreating("file")}
                    className="grid h-6 w-6 place-items-center rounded text-graphite-text/60 hover:bg-graphite-3 hover:text-graphite-text"
                  >
                    <FilePlus2 size={13} />
                  </button>
                  <button
                    title={t("newFolder")}
                    onClick={() => setCreating("folder")}
                    className="grid h-6 w-6 place-items-center rounded text-graphite-text/60 hover:bg-graphite-3 hover:text-graphite-text"
                  >
                    <FolderPlus size={13} />
                  </button>
                </div>
              </div>

              {rail === "search" && (
                <div className="px-3 pb-3">
                  <input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="w-full rounded-lg border border-graphite-line bg-graphite px-2.5 py-2 text-[12px] text-graphite-text outline-none focus:border-hazard"
                  />
                </div>
              )}

              {rail === "commit" && (
                <div className="space-y-3 px-3 pb-4">
                  <textarea
                    value={commitMsg}
                    onChange={(e) => setCommitMsg(e.target.value)}
                    placeholder={t("commitMessage")}
                    rows={3}
                    className="w-full rounded-lg border border-graphite-line bg-graphite px-2.5 py-2 text-[12px] text-graphite-text outline-none focus:border-hazard"
                  />
                  {mode === "project" && (
                    <>
                      <select
                        value={targetRepo}
                        onChange={(e) => setTargetRepo(e.target.value)}
                        className="w-full rounded-lg border border-graphite-line bg-graphite px-2.5 py-2 text-[12px] text-graphite-text outline-none focus:border-hazard"
                      >
                        <option value="">{t("selectRepo")}</option>
                        {repoList.map((r) => (
                          <option key={r.id} value={r.full_name}>
                            {r.full_name}
                          </option>
                        ))}
                      </select>
                      <input
                        value={targetBranch}
                        onChange={(e) => setTargetBranch(e.target.value)}
                        placeholder={t("branch")}
                        className="w-full rounded-lg border border-graphite-line bg-graphite px-2.5 py-2 text-[12px] text-graphite-text outline-none focus:border-hazard"
                      />
                    </>
                  )}
                  <div className="space-y-1">
                    {files.filter((f) => f.modified).map((f) => (
                      <div key={f.path} className="flex items-center gap-2 text-[11px] text-graphite-text/80">
                        <Circle size={7} className="text-hazard" fill="currentColor" />
                        <span className="truncate">{f.path}</span>
                      </div>
                    ))}
                    {dirtyCount === 0 && <p className="text-[11px] text-graphite-text/40">No changes</p>}
                  </div>
                  <button
                    onClick={commitAll}
                    disabled={busy}
                    className="w-full rounded-lg bg-hazard py-2 text-[12px] font-semibold text-white transition-colors hover:bg-hazard-2 disabled:opacity-50"
                  >
                    {t("commitChanges")}
                  </button>
                  {mode === "project" && (
                    <button
                      onClick={saveProject}
                      className="w-full rounded-lg border border-graphite-line py-2 text-[12px] text-graphite-text transition-colors hover:bg-graphite-3"
                    >
                      {t("save")} {t("workspace")}
                    </button>
                  )}
                </div>
              )}

              {rail === "explorer" && (
                <div className="thin-scroll max-h-[520px] overflow-auto pb-3">
                  {visible.length === 0 && (
                    <p className="px-4 py-6 text-[11.5px] leading-relaxed text-graphite-text/40">
                      {t("emptyFiles")}
                      <br />
                      {t("dropSub")}
                    </p>
                  )}
                  {visible.map(({ node, depth }) => (
                    <div
                      key={node.path}
                      className={clsx(
                        "group flex items-center gap-1.5 py-[5px] pe-2 ps-3 text-[12px] transition-colors",
                        active === node.path ? "bg-graphite-3 text-white" : "text-graphite-text/75 hover:bg-graphite-3/60"
                      )}
                      style={{ paddingInlineStart: 10 + depth * 12 }}
                    >
                      {node.type === "dir" ? (
                        <button
                          onClick={() =>
                            setOpenDirs((s) => {
                              const n = new Set(s);
                              n.has(node.path) ? n.delete(node.path) : n.add(node.path);
                              return n;
                            })
                          }
                          className="flex items-center gap-1.5"
                        >
                          {openDirs.has(node.path) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          <FileIcon name={node.name} size={14} folder />
                          <span className="truncate">{node.name}</span>
                        </button>
                      ) : (
                        <button onClick={() => openFile(node.path)} className="flex min-w-0 flex-1 items-center gap-1.5">
                          <FileIcon name={node.name} size={14} />
                          <span className="truncate">{node.name}</span>
                          {files.find((f) => f.path === node.path)?.modified && (
                            <span className="ms-auto h-1.5 w-1.5 shrink-0 rounded-full bg-hazard" />
                          )}
                        </button>
                      )}
                      {node.type === "file" && (
                        <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            title={t("rename")}
                            onClick={() => {
                              setRenaming(node.path);
                              setRenameTo(node.path);
                            }}
                            className="grid h-5 w-5 place-items-center rounded text-graphite-text/60 hover:text-white"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            title={t("delete")}
                            onClick={() => setDeleting(node.path)}
                            className="grid h-5 w-5 place-items-center rounded text-graphite-text/60 hover:text-hazard"
                          >
                            <Trash2 size={11} />
                          </button>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </aside>
          )}

          {/* editor area */}
          <section className="flex min-w-0 flex-1 flex-col">
            {/* tab strip */}
            <div className="thin-scroll flex items-stretch overflow-x-auto border-b border-graphite-line bg-graphite-2">
              {openTabs.map((tab) => {
                const f = files.find((x) => x.path === tab);
                return (
                  <button
                    key={tab}
                    onClick={() => setActive(tab)}
                    className={clsx(
                      "group flex shrink-0 items-center gap-2 border-e border-graphite-line px-3.5 py-2.5 text-[11.5px] transition-colors",
                      active === tab ? "bg-graphite text-white" : "text-graphite-text/60 hover:text-graphite-text"
                    )}
                  >
                    <FileIcon name={baseName(tab)} size={13} />
                    <span className="max-w-[150px] truncate">{baseName(tab)}</span>
                    {f?.modified && <span className="h-1.5 w-1.5 rounded-full bg-hazard" />}
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenTabs((ts) => ts.filter((x) => x !== tab));
                        if (active === tab) setActive("");
                      }}
                      className="grid h-4 w-4 place-items-center rounded opacity-0 transition-opacity hover:bg-graphite-3 group-hover:opacity-100"
                    >
                      <X size={11} />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* breadcrumb */}
            <div className="flex items-center gap-1.5 border-b border-graphite-line bg-graphite px-4 py-1.5 text-[11px] text-graphite-text/55">
              {active ? (
                active.split("/").map((seg, i, arr) => (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <ChevronRight size={11} className="rtl:rotate-180" />}
                    <span className={i === arr.length - 1 ? "text-graphite-text" : ""}>{seg}</span>
                  </span>
                ))
              ) : (
                <span>{t("emptyFiles")}</span>
              )}
            </div>

            {/* code surface */}
            <div className="relative h-[420px] flex-1 bg-graphite">
              {activeFile ? (
                activeFile.binary ? (
                  <div className="grid h-full place-items-center px-6 text-center">
                    <div>
                      <FileIcon name={activeFile.path} size={54} />
                      <p className="mt-4 text-[13px] text-graphite-text/70">
                        {activeFile.dataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={activeFile.dataUrl} alt={activeFile.path} className="mx-auto max-h-[260px] rounded-lg border border-graphite-line" />
                        ) : (
                          t("noPreview")
                        )}
                      </p>
                      <p className="mt-3 text-[11px] text-graphite-text/40">{t("downloadInstead")}</p>
                    </div>
                  </div>
                ) : (
                  <CodeEditor
                    value={activeFile.content}
                    onChange={(v) => setContent(activeFile.path, v)}
                    onCursor={(line, col) => setCursor({ line, col })}
                    fileName={activeFile.path}
                    height="100%"
                    fontSize={store.fontSize}
                    tabSize={store.tabSize}
                    wordWrap={store.wordWrap}
                  />
                )
              ) : (
                <div className="grid h-full place-items-center px-6 text-center">
                  <div>
                    <Code2 size={38} className="mx-auto text-graphite-text/25" />
                    <h3 className="display mt-4 text-[20px] text-graphite-text">{t("dropHere")}</h3>
                    <p className="mt-2 text-[12.5px] text-graphite-text/50">{t("dropSub")}</p>
                    <button
                      onClick={() => folderInputRef.current?.click()}
                      className="mt-5 rounded-lg bg-hazard px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-hazard-2"
                    >
                      {t("uploadFolder")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* status bar */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-graphite-line bg-graphite-2 px-4 py-2 text-[10.5px] text-graphite-text/60">
              <span className="flex items-center gap-1.5">
                <GitBranch size={11} /> {targetBranch}
              </span>
              <span className="tabular">
                Ln {cursor.line}, Col {cursor.col}
              </span>
              <span className="tabular">{store.tabSize} spaces</span>
              <span>UTF-8</span>
              <span>LF</span>
              <span className="ms-auto flex items-center gap-1.5">
                {activeFile ? fileMeta(activeFile.path).label : "—"}
              </span>
              <span className="tabular">{activeFile ? formatBytes(activeFile.content.length) : ""}</span>
              {dirtyCount > 0 && (
                <span className="flex items-center gap-1 text-hazard">
                  <Check size={11} /> {dirtyCount} modified
                </span>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* below-editor helpers */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="stencil-rule">
            <span className="label text-muted">{t("upload")}</span>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">{t("dropSub")}</p>
          <Button variant="outline" className="mt-4 w-full" onClick={() => folderInputRef.current?.click()}>
            <FolderPlus size={15} /> {t("uploadFolder")}
          </Button>
        </Card>
        <Card className="p-5">
          <div className="stencil-rule">
            <span className="label text-muted">{t("unzip")}</span>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Import a .zip and its folder structure is rebuilt inside the project — or export the whole project as an archive.
          </p>
          <div className="mt-4 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => zipInputRef.current?.click()}>
              <Package size={15} /> {t("unzip")}
            </Button>
            <Button variant="outline" className="flex-1" onClick={exportZip}>
              <Package size={15} /> {t("exportZip")}
            </Button>
          </div>
        </Card>
        <Card className="p-5">
          <div className="stencil-rule">
            <span className="label text-hazard">{t("pushToRepo")}</span>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            {mode === "repo"
              ? `Every save is committed straight to ${repoParam}.`
              : "Commit the whole workspace to a repository in one atomic push."}
          </p>
          <div className="mt-4 flex items-center gap-2">
            {mode === "repo" ? (
              <Link href={`/repo?repo=${repoParam}`} className="flex-1">
                <Button variant="dark" className="w-full">
                  <ArrowLeft size={15} /> {t("repoEditor")}
                </Button>
              </Link>
            ) : (
              <Button variant="dark" className="w-full" onClick={saveProject}>
                <Sparkles size={15} /> {t("save")}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={async (e) => {
          const files = await fromInputFiles(e.target.files!);
          if (files.length) addDropped(files);
          e.target.value = "";
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // @ts-expect-error -- directory picker
        webkitdirectory=""
        className="hidden"
        onChange={async (e) => {
          const files = await fromInputFiles(e.target.files!);
          if (files.length) addDropped(files);
          e.target.value = "";
        }}
      />
      <input
        ref={zipInputRef}
        type="file"
        accept=".zip"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          try {
            const entries = await unzipToFiles(new Uint8Array(await f.arrayBuffer()));
            await addDropped(entries);
          } catch (err) {
            toast((err as Error).message, "err");
          } finally {
            setBusy(false);
            e.target.value = "";
          }
        }}
      />

      {/* modals */}
      <Modal open={!!creating} onClose={() => setCreating(null)} title={creating === "folder" ? t("newFolder") : t("newFile")}>
        <Field label={t("name")}>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} className={inputCls} placeholder="src/index.ts" autoFocus />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCreating(null)}>
            {t("cancel")}
          </Button>
          <Button variant="primary" onClick={() => createEntry(creating!)}>
            {t("create")}
          </Button>
        </div>
      </Modal>

      <Modal open={!!renaming} onClose={() => setRenaming(null)} title={t("rename")}>
        <Field label="New path" hint="Rename the file, change its extension, or move it into another folder.">
          <input value={renameTo} onChange={(e) => setRenameTo(e.target.value)} className={inputCls} autoFocus />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRenaming(null)}>
            {t("cancel")}
          </Button>
          <Button variant="primary" onClick={() => renaming && renameFile(renaming, renameTo.trim())}>
            {t("save")}
          </Button>
        </div>
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t("delete")}>
        <p className="text-[14px] text-ink-2">
          Delete <strong className="tabular">{deleting}</strong>?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            {t("cancel")}
          </Button>
          <Button variant="primary" onClick={() => deleting && removeFile(deleting)}>
            <Trash2 size={15} /> {t("delete")}
          </Button>
        </div>
      </Modal>

    </div>
  );
}

export type { WorkspaceFile };
