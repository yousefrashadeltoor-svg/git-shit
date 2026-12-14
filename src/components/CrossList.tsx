"use client";

import { useEffect, useState } from "react";
import { CircleDot, GitPullRequest } from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Card, EmptyState, Spinner } from "@/components/ui";
import { gh, relativeTime, type GhIssue } from "@/lib/github";

export function CrossList({ kind }: { kind: "issues" | "pulls" }) {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const token = useApp((s) => s.token);
  const [items, setItems] = useState<GhIssue[] | null>(null);

  useEffect(() => {
    if (!token) return;
    setItems(null);
    const q = kind === "issues" ? "involves:@me is:issue is:open" : "involves:@me is:pr is:open";
    gh<{ items: GhIssue[] }>(`/search/issues?q=${encodeURIComponent(q)}&per_page=30&sort=updated`)
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, [token, kind]);

  return (
    <div className="py-10">
      <div className="stencil-rule">
        <span className="label text-hazard">{kind === "issues" ? "Issues" : "Pull requests"}</span>
      </div>
      <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.2rem)]">{kind === "issues" ? t("issues") : t("pulls")}</h1>
      <p className="mt-3 max-w-[62ch] text-[14px] leading-relaxed text-muted">
        {kind === "issues"
          ? "Everything you opened, commented on or were assigned to — live across your repositories."
          : "Reviews waiting on you, and the proposals you are part of."}
      </p>

      <div className="mt-8">
        {!items ? (
          <Spinner label={t("loading")} />
        ) : items.length === 0 ? (
          <EmptyState
            title={kind === "issues" ? "No open issues" : "No open pull requests"}
            hint="Nothing is waiting on you right now."
          />
        ) : (
          <Card className="overflow-hidden">
            {items.map((i) => (
              <a
                key={i.id}
                href={i.html_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 border-b border-line px-5 py-4 last:border-b-0 transition-colors hover:bg-paper-2/60"
              >
                {kind === "issues" ? (
                  <CircleDot size={17} className="mt-0.5 shrink-0 text-mint" />
                ) : (
                  <GitPullRequest size={17} className="mt-0.5 shrink-0 text-mint" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{i.title}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                    <span className="tabular">{(i as unknown as { repository_url: string }).repository_url?.split("/repos/")[1]}</span>
                    <span>
                      #{i.number} · {relativeTime(i.created_at, locale)} · {i.user.login}
                    </span>
                    {i.labels.slice(0, 3).map((l) => (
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
                <Badge tone="muted">{i.state}</Badge>
              </a>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
