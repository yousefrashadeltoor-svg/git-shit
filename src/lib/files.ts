"use client";

/* ------------------------------- path utils ------------------------------- */

export const baseName = (p: string) => p.split("/").filter(Boolean).pop() || "";
export const dirName = (p: string) => {
  const parts = p.split("/").filter(Boolean);
  parts.pop();
  return parts.join("/");
};
export const extOf = (p: string) => {
  const b = baseName(p);
  const i = b.lastIndexOf(".");
  return i > 0 ? b.slice(i + 1).toLowerCase() : "";
};
export const joinPath = (...parts: string[]) => parts.filter(Boolean).join("/").replace(/\/+/g, "/");

export type FileKind =
  | "image"
  | "svg"
  | "video"
  | "audio"
  | "pdf"
  | "doc"
  | "sheet"
  | "slide"
  | "markdown"
  | "code"
  | "data"
  | "style"
  | "archive"
  | "font"
  | "text"
  | "binary";

export interface FileMeta {
  kind: FileKind;
  lang: string;
  label: string;
  /** icon key rendered by <FileIcon/> */
  icon: string;
  editable: boolean;
  previewable: boolean;
}

const CODE: Record<string, string> = {
  js: "javascript", jsx: "jsx", mjs: "javascript", cjs: "javascript",
  ts: "typescript", tsx: "tsx", mts: "typescript",
  json: "json", jsonc: "json", map: "json",
  html: "html", htm: "html", xhtml: "html", vue: "html", svelte: "html",
  css: "css", scss: "scss", sass: "scss", less: "less",
  md: "markdown", markdown: "markdown", mdx: "markdown",
  py: "python", pyw: "python", pyi: "python", ipynb: "python",
  rb: "ruby", php: "php", java: "java", kt: "kotlin", kts: "kotlin",
  go: "go", rs: "rust", c: "c", h: "c", cc: "cpp", cpp: "cpp", hpp: "cpp", cs: "csharp",
  swift: "swift", m: "objectivec", scala: "scala", dart: "dart", lua: "lua", r: "r",
  sh: "shell", bash: "shell", zsh: "shell", fish: "shell", ps1: "powershell", bat: "shell",
  yml: "yaml", yaml: "yaml", toml: "toml", ini: "ini", cfg: "ini", conf: "ini", env: "ini",
  xml: "xml", svg: "xml", gradle: "groovy", groovy: "groovy",
  sql: "sql", graphql: "sql", gql: "sql", prisma: "sql",
  dockerfile: "dockerfile", makefile: "shell", cmake: "shell",
  tex: "latex", bib: "latex", csv: "csv", tsv: "csv",
  lock: "yaml", txt: "text", log: "text",
};

const ICONS: Record<string, string> = {
  js: "js", jsx: "react", mjs: "js", cjs: "js",
  ts: "ts", tsx: "react", mts: "ts",
  json: "json", jsonc: "json", map: "json",
  html: "html", htm: "html", xhtml: "html",
  css: "css", scss: "sass", sass: "sass", less: "less",
  md: "markdown", markdown: "markdown", mdx: "markdown",
  py: "python", ipynb: "python",
  rb: "ruby", php: "php", java: "java", kt: "kotlin",
  go: "go", rs: "rust", c: "c", h: "c", cc: "cpp", cpp: "cpp", hpp: "cpp", cs: "csharp",
  swift: "swift", scala: "scala", dart: "dart", lua: "lua", r: "r",
  sh: "shell", bash: "shell", zsh: "shell", ps1: "shell", bat: "shell",
  yml: "yaml", yaml: "yaml", toml: "yaml", ini: "config", cfg: "config", conf: "config", env: "config",
  xml: "xml", svg: "svg", vue: "vue", svelte: "svelte",
  sql: "sql", graphql: "graphql", gql: "graphql", prisma: "prisma",
  csv: "sheet", tsv: "sheet", xls: "sheet", xlsx: "sheet", ods: "sheet", numbers: "sheet",
  doc: "doc", docx: "doc", odt: "doc", rtf: "doc", pages: "doc",
  ppt: "slide", pptx: "slide", odp: "slide", key: "slide",
  pdf: "pdf",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", bmp: "image", ico: "image", avif: "image", tif: "image",
  mp4: "video", webm: "video", mov: "video", mkv: "video", avi: "video",
  mp3: "audio", wav: "audio", ogg: "audio", flac: "audio", m4a: "audio", aac: "audio",
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive", tgz: "archive", bz2: "archive", xz: "archive",
  ttf: "font", otf: "font", woff: "font", woff2: "font", eot: "font",
  lock: "lock", txt: "text", log: "text", gitignore: "git", dockerfile: "docker", makefile: "make",
};

export function fileMeta(name: string): FileMeta {
  const lower = name.toLowerCase();
  const ext = extOf(lower);
  const special: Record<string, string> = {
    dockerfile: "dockerfile",
    makefile: "shell",
    "caddyfile": "shell",
    "rakefile": "ruby",
    "gemfile": "ruby",
    "procfile": "shell",
  };
  const lang = special[lower] || CODE[ext] || (lower === "dockerfile" ? "dockerfile" : "text");

  let kind: FileKind = "text";
  if (ext === "svg") kind = "svg";
  else if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "ico", "avif", "tif"].includes(ext)) kind = "image";
  else if (["mp4", "webm", "mov", "mkv", "avi"].includes(ext)) kind = "video";
  else if (["mp3", "wav", "ogg", "flac", "m4a", "aac"].includes(ext)) kind = "audio";
  else if (ext === "pdf") kind = "pdf";
  else if (["doc", "docx", "odt", "rtf", "pages"].includes(ext)) kind = "doc";
  else if (["csv", "tsv", "xls", "xlsx", "ods", "numbers"].includes(ext)) kind = "sheet";
  else if (["ppt", "pptx", "odp", "key"].includes(ext)) kind = "slide";
  else if (["md", "markdown", "mdx"].includes(ext)) kind = "markdown";
  else if (["zip", "rar", "7z", "tar", "gz", "tgz", "bz2", "xz"].includes(ext)) kind = "archive";
  else if (["ttf", "otf", "woff", "woff2", "eot"].includes(ext)) kind = "font";
  else if (["json", "yml", "yaml", "toml", "ini", "cfg", "conf", "env", "xml", "csv"].includes(ext)) kind = "data";
  else if (["css", "scss", "sass", "less"].includes(ext)) kind = "style";
  else if (CODE[ext] || special[lower]) kind = "code";

  const icon = ICONS[ext] || (lower === "dockerfile" ? "docker" : lower === "makefile" ? "make" : "text");
  return {
    kind,
    lang,
    label: ext ? ext.toUpperCase() : "TEXT",
    icon,
    editable: !["image", "video", "audio", "pdf", "archive", "font", "doc", "sheet", "slide"].includes(kind),
    previewable: ["image", "svg", "video", "audio", "pdf", "markdown", "doc", "sheet", "slide", "code", "text", "data", "style"].includes(kind),
  };
}

export function formatBytes(n: number): string {
  if (!n && n !== 0) return "—";
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)} ${units[i]}`;
}

export const isProbablyBinaryName = (name: string) =>
  ["image", "video", "audio", "pdf", "archive", "font", "doc", "sheet", "slide", "binary"].includes(fileMeta(name).kind);

export const langColor: Record<string, string> = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Ruby: "#701516",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  Kotlin: "#A97BFF",
  Swift: "#F05138",
  PHP: "#4F5D95",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  Shell: "#89e051",
  Vue: "#41b883",
  Dart: "#00B4AB",
  Scala: "#c22d40",
  Lua: "#000080",
  SQL: "#e38c00",
  Makefile: "#427819",
  Dockerfile: "#384d54",
  Jupyter: "#DA5B0B",
  Markdown: "#083fa1",
};

/* ------------------------- folder / drag & drop input ------------------------- */

export interface DroppedFile {
  path: string;
  file: File;
}

export async function fromInputFiles(files: FileList | File[]): Promise<DroppedFile[]> {
  const arr = Array.from(files as ArrayLike<File>);
  return arr.map((f) => {
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
    return { path: rel && rel.length ? rel : f.name, file: f };
  });
}

export async function fromDataTransfer(dt: DataTransfer): Promise<DroppedFile[]> {
  const items = Array.from(dt.items || []);
  const entries = items.map((i) => (i as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[];
  if (entries.length) {
    const out: DroppedFile[] = [];
    for (const e of entries) await walkEntry(e, "", out);
    return out;
  }
  return fromInputFiles(dt.files);
}

async function walkEntry(entry: FileSystemEntry, prefix: string, out: DroppedFile[]): Promise<void> {
  const path = joinPath(prefix, entry.name);
  if (entry.isFile) {
    const file = await new Promise<File | null>((resolve) => (entry as FileSystemFileEntry).file(resolve, () => resolve(null)));
    if (file) out.push({ path, file });
    return;
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const children = await new Promise<FileSystemEntry[]>((resolve) => {
      const all: FileSystemEntry[] = [];
      const readBatch = () =>
        reader.readEntries((batch) => {
          if (!batch.length) resolve(all);
          else {
            all.push(...batch);
            readBatch();
          }
        }, () => resolve(all));
      readBatch();
    });
    for (const c of children) await walkEntry(c, path, out);
  }
}

export async function fileToText(file: File): Promise<string> {
  return await file.text();
}

export async function fileToDataUrl(file: File): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("read failed"));
    fr.readAsDataURL(file);
  });
}

export async function fileToBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

/* --------------------------------- zip --------------------------------- */

export async function zipFiles(files: { path: string; bytes: Uint8Array }[], zipName = "project.zip") {
  const { zipSync, strToU8 } = await import("fflate");
  const tree: Record<string, unknown> = {};
  for (const f of files) {
    const parts = f.path.split("/").filter(Boolean);
    let node = tree;
    for (let i = 0; i < parts.length - 1; i++) {
      node[parts[i]] = node[parts[i]] || {};
      node = node[parts[i]] as Record<string, unknown>;
    }
    node[parts[parts.length - 1]] = f.bytes;
  }
  const data = zipSync(tree as never, { level: 6, mtime: new Date() });
  const blob = new Blob([data as unknown as BlobPart], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = zipName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  void strToU8;
}

export async function unzipToFiles(bytes: Uint8Array, prefix = ""): Promise<DroppedFile[]> {
  const { unzipSync, strFromU8 } = await import("fflate");
  const entries = unzipSync(bytes);
  const out: DroppedFile[] = [];
  for (const [path, data] of Object.entries(entries)) {
    if (path.endsWith("/")) continue;
    const full = joinPath(prefix, path);
    const isText = !isProbablyBinaryName(path) && data.length < 2_000_000;
    const file = isText
      ? new File([strFromU8(data)], baseName(path), { type: "text/plain" })
      : new File([data as unknown as BlobPart], baseName(path));
    Object.defineProperty(file, "zipPath", { value: full });
    out.push({ path: full, file });
  }
  return out;
}

/* --------------------------------- tree --------------------------------- */

export interface TreeNode {
  name: string;
  path: string;
  type: "file" | "dir";
  size?: number;
  sha?: string;
  children: TreeNode[];
}

export function buildTree(files: { path: string; type: "file" | "dir"; size?: number; sha?: string }[]): TreeNode[] {
  const root: TreeNode[] = [];
  const map = new Map<string, TreeNode>();
  const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path));
  for (const f of sorted) {
    const parts = f.path.split("/").filter(Boolean);
    let acc = root;
    let current = "";
    for (let i = 0; i < parts.length; i++) {
      current = current ? `${current}/${parts[i]}` : parts[i];
      const isLeaf = i === parts.length - 1;
      let node = map.get(current);
      if (!node) {
        node = {
          name: parts[i],
          path: current,
          type: isLeaf ? f.type : "dir",
          size: isLeaf ? f.size : undefined,
          sha: isLeaf ? f.sha : undefined,
          children: [],
        };
        map.set(current, node);
        acc.push(node);
      } else if (isLeaf) {
        node.type = f.type;
        node.size = f.size;
        node.sha = f.sha;
      }
      acc = node.children;
    }
  }
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1));
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(root);
  return root;
}

export function flattenVisible(nodes: TreeNode[], open: Set<string>, depth = 0): { node: TreeNode; depth: number }[] {
  const out: { node: TreeNode; depth: number }[] = [];
  for (const n of nodes) {
    out.push({ node: n, depth });
    if (n.type === "dir" && open.has(n.path)) out.push(...flattenVisible(n.children, open, depth + 1));
  }
  return out;
}

export function downloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.target = "_blank";
  a.click();
}
