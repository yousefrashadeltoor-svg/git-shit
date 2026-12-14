"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { Download, ExternalLink, Copy, Check, FileWarning } from "lucide-react";
import { fileMeta, formatBytes } from "@/lib/files";
import { useApp, useT } from "@/lib/store";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export interface PreviewProps {
  name: string;
  path: string;
  /** raw text content (decoded) */
  text?: string;
  /** object URL / data URL for binary files */
  url?: string;
  htmlUrl?: string;
  downloadUrl?: string;
  size: number;
  sha: string;
}

export function FilePreview({ file }: { file: PreviewProps }) {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const toast = useApp((s) => s.toast);
  const [copied, setCopied] = useState(false);
  const meta = useMemo(() => fileMeta(file.name), [file.name]);

  function copyRaw() {
    navigator.clipboard?.writeText(file.text || "").then(() => {
      setCopied(true);
      toast(t("copied"));
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-card">
      {/* header */}
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <span className="tabular truncate text-[13px] font-medium text-ink">{file.path}</span>
        <span className="tabular rounded-full bg-paper-2 px-2 py-1 text-[10.5px] text-muted">
          {meta.label} · {formatBytes(file.size)} · {file.sha.slice(0, 7)}
        </span>
        <div className="ms-auto flex items-center gap-1.5">
          {file.text !== undefined && (
            <button
              onClick={copyRaw}
              className="flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-[11.5px] font-medium transition-colors hover:border-ink"
            >
              {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
              {t("copy")}
            </button>
          )}
          {(file.downloadUrl || file.url) && (
            <a
              href={file.downloadUrl || file.url}
              download={file.name}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-[11.5px] font-medium transition-colors hover:border-ink"
            >
              <Download size={13} /> {t("download")}
            </a>
          )}
          {file.htmlUrl && (
            <a
              href={file.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-[11.5px] font-medium transition-colors hover:border-ink"
            >
              <ExternalLink size={13} /> GitHub
            </a>
          )}
        </div>
      </div>

      {/* body */}
      <div className="bg-paper-2/40">
        {meta.kind === "image" && file.url && (
          <div className="flex items-center justify-center p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file.url} alt={file.name} className="max-h-[62vh] rounded-[10px] border border-line bg-card object-contain" />
          </div>
        )}

        {meta.kind === "svg" && (
          <div className="p-6">
            <div
              className="grid min-h-[220px] place-items-center rounded-[10px] border border-line bg-card p-4"
              style={{
                backgroundImage:
                  "linear-gradient(45deg,#efe9e1 25%,transparent 25%),linear-gradient(-45deg,#efe9e1 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#efe9e1 75%),linear-gradient(-45deg,transparent 75%,#efe9e1 75%)",
                backgroundSize: "18px 18px",
                backgroundPosition: "0 0,0 9px,9px -9px,-9px 0",
              }}
              dangerouslySetInnerHTML={{ __html: file.text || "" }}
            />
          </div>
        )}

        {meta.kind === "video" && file.url && (
          <div className="p-6">
            <video src={file.url} controls className="max-h-[62vh] w-full rounded-[10px] border border-line bg-black" />
          </div>
        )}

        {meta.kind === "audio" && file.url && (
          <div className="flex flex-col items-center gap-5 p-10">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-ink text-paper">
              <span className="label">{meta.label}</span>
            </div>
            <audio src={file.url} controls className="w-full max-w-xl" />
          </div>
        )}

        {meta.kind === "pdf" && file.url && (
          <iframe title={file.name} src={file.url} className="h-[70vh] w-full border-0 bg-card" />
        )}

        {meta.kind === "markdown" && (
          <article className="mx-auto max-w-[74ch] px-7 py-9 text-[14.5px] leading-[1.85] text-ink prose-headings:font-[var(--font-display)]">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{file.text || ""}</ReactMarkdown>
          </article>
        )}

        {(meta.kind === "code" || meta.kind === "data" || meta.kind === "style" || meta.kind === "text") && (
          <pre className="thin-scroll max-h-[62vh] overflow-auto px-5 py-5 font-mono text-[12.5px] leading-[1.75] text-ink">
            <code>{file.text || ""}</code>
          </pre>
        )}

        {!meta.previewable && (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <FileWarning size={30} className="text-muted" />
            <h3 className="display text-[19px]">{t("noPreview")}</h3>
            <p className="max-w-sm text-[13px] leading-relaxed text-muted">{t("downloadInstead")}</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-line px-5 py-2.5">
        <span className="tabular text-[11px] text-muted">
          {file.text ? `${file.text.split("\n").length} ${t("lines")}` : formatBytes(file.size)}
        </span>
        <span className="tabular text-[11px] text-muted">
          {meta.kind} · {locale}
        </span>
      </div>
    </div>
  );
}

export function PreviewChrome({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={clsx("overflow-hidden rounded-[14px] border border-line bg-card", className)}>{children}</div>;
}
