"use client";

import { useEffect, useState } from "react";
import { Bell, Check, CircleDot, GitPullRequest, MessageSquare, Tag, Star } from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Button, Card, EmptyState, Spinner } from "@/components/ui";
import { listNotifications, markNotificationRead, markAllRead, relativeTime, type GhNotification } from "@/lib/github";

const ICONS: Record<string, typeof Bell> = {
  Issue: CircleDot,
  PullRequest: GitPullRequest,
  Discussion: MessageSquare,
  Release: Tag,
  Commit: Bell,
};

export default function NotificationsPage() {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const token = useApp((s) => s.token);
  const toast = useApp((s) => s.toast);
  const [items, setItems] = useState<GhNotification[] | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!token) return;
    setItems(null);
    listNotifications(showAll)
      .then(setItems)
      .catch(() => setItems([]));
  }, [token, showAll]);

  async function markRead(n: GhNotification) {
    setItems((its) => (its || []).map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
    try {
      await markNotificationRead(n.id);
    } catch {
      toast("Could not mark as read", "err");
    }
  }

  return (
    <div className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="stencil-rule">
            <span className="label text-hazard">Inbox</span>
          </div>
          <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.2rem)]">{t("notifications")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={showAll ? "ghost" : "outline"} size="sm" onClick={() => setShowAll(false)}>
            {t("unread")}
          </Button>
          <Button variant={showAll ? "outline" : "ghost"} size="sm" onClick={() => setShowAll(true)}>
            {t("all")}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={async () => {
              try {
                await markAllRead();
                setItems((its) => (its || []).map((x) => ({ ...x, unread: false })));
                toast(t("markAllRead"));
              } catch (e) {
                toast((e as Error).message, "err");
              }
            }}
          >
            <Check size={14} /> {t("markAllRead")}
          </Button>
        </div>
      </div>

      <div className="mt-8">
        {!items ? (
          <Spinner label={t("loading")} />
        ) : items.length === 0 ? (
          <EmptyState title="Inbox zero" hint="You are all caught up. Notifications appear here when something needs your attention." />
        ) : (
          <Card className="overflow-hidden">
            {items.map((n) => {
              const Icon = ICONS[n.subject.type] || Bell;
              return (
                <div
                  key={n.id}
                  className="group flex items-start gap-4 border-b border-line px-5 py-4 last:border-b-0 transition-colors hover:bg-paper-2/60"
                >
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.unread ? "bg-hazard" : "bg-line-2"}`}
                    aria-hidden="true"
                  />
                  <Icon size={17} className="mt-0.5 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1">
                    <a
                      href={n.subject.url ? n.subject.url.replace("api.github.com/repos", "github.com").replace(/\/pulls\/\d+$/, (m) => m.replace("pulls", "pull")) : n.repository.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-[14px] font-semibold text-ink hover:text-tech"
                    >
                      {n.subject.title}
                    </a>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                      <span className="tabular">{n.repository.full_name}</span>
                      <Badge tone="muted">{n.reason}</Badge>
                      <span>{relativeTime(n.updated_at, locale)}</span>
                    </p>
                  </div>
                  {n.unread && (
                    <Button variant="outline" size="sm" onClick={() => markRead(n)}>
                      <Check size={13} /> {t("status")}
                    </Button>
                  )}
                </div>
              );
            })}
          </Card>
        )}
      </div>

      <div className="mt-8 flex items-center gap-2 text-[12px] text-muted">
        <Star size={13} className="text-hazard" />
        Notifications come straight from your GitHub inbox — marking one read here marks it read on GitHub.
      </div>
    </div>
  );
}
