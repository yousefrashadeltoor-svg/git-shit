"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  FolderUp,
  Code2,
  Eye,
  KeyRound,
  ShieldCheck,
  Smartphone,
  Plug,
  Zap,
  GitBranch,
  Star,
  GitFork,
  Clock,
} from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { asset } from "@/lib/asset";
import { Badge, Button, Card, EmptyState, Spinner, Stat } from "@/components/ui";
import { FileIcon } from "@/components/FileIcon";
import { listRepos, listNotifications, relativeTime, type Repo } from "@/lib/github";

const FEATURES = [
  {
    icon: FolderUp,
    title: "Drop a whole folder",
    body: "Upload a directory exactly as it is on your disk — nested folders, dotfiles, everything. Or unzip an archive straight into the repository.",
  },
  {
    icon: Code2,
    title: "A real editor",
    body: "Activity bar, tabs, breadcrumbs, syntax highlighting, Ln/Col status bar, autosave and one-click commit. Built for code, not for forms.",
  },
  {
    icon: Eye,
    title: "Preview everything",
    body: "SVG, images, video, audio, PDF, Markdown, notebooks and documents render inline. No downloading just to see what a file is.",
  },
  {
    icon: KeyRound,
    title: "Four ways to connect",
    body: "Personal access token, OAuth web flow, GitHub device flow and one-tap provider sign-in. Pick whichever fits — all of them work.",
  },
  {
    icon: Zap,
    title: "Large files, handled",
    body: "Anything above the small-file path goes through the Git Blobs + Trees API, so big binaries land in one clean commit.",
  },
  {
    icon: GitBranch,
    title: "Move, rename, split",
    body: "Rename a file or its extension, drag it into another folder, create folders, delete anything — pushed as a single atomic commit.",
  },
];

export default function HomePage() {
  const t = useT();
  const user = useApp((s) => s.user);
  const token = useApp((s) => s.token);
  const locale = useApp((s) => s.locale);
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [activity, setActivity] = useState<{ title: string; repo: string; at: string; unread: boolean }[]>([]);

  useEffect(() => {
    if (!token) return;
    listRepos({ per_page: 8, sort: "pushed" })
      .then(setRepos)
      .catch(() => setRepos([]));
    listNotifications(true)
      .then((n) =>
        setActivity(
          n.slice(0, 6).map((x) => ({
            title: x.subject.title,
            repo: x.repository.full_name,
            at: x.updated_at,
            unread: x.unread,
          }))
        )
      )
      .catch(() => setActivity([]));
  }, [token, locale]);

  if (!token) return <Landing />;

  return (
    <div className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="stencil-rule">
            <span className="label text-muted">{t("connectedAs")}</span>
          </div>
          <h1 className="display mt-3 text-[clamp(2.2rem,5vw,3.4rem)]">
            {user?.name || user?.login || ""}
            <span className="text-hazard">.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            {user?.bio || t("tagline")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <Stat value={user?.public_repos ?? 0} label={t("repos")} href="/repositories" />
          <Stat value={user?.followers ?? 0} label={t("followers")} href="/profile" />
          <Stat value={user?.following ?? 0} label={t("following")} href="/profile" />
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="display text-[20px]">{t("repos")}</h2>
            <Link href="/repositories" className="flex items-center gap-1.5 text-[13px] font-medium text-tech hover:underline">
              {t("all")} <ArrowRight size={14} />
            </Link>
          </div>

          {!repos ? (
            <Spinner label={t("loading")} />
          ) : repos.length === 0 ? (
            <EmptyState
              title={t("noRepos")}
              hint={t("noReposHint")}
              action={
                <>
                  <Link href="/new">
                    <Button variant="primary">{t("newRepo")}</Button>
                  </Link>
                  <Link href="/editor">
                    <Button variant="outline">{t("editor")}</Button>
                  </Link>
                </>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-[14px] border border-line bg-card">
              {repos.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.035, 0.3) }}
                  className="group flex items-start gap-4 border-b border-line px-5 py-4 last:border-b-0 transition-colors hover:bg-paper-2/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/repo?repo=${r.full_name}`}
                        className="truncate text-[15px] font-semibold text-tech group-hover:underline"
                      >
                        {r.name}
                      </Link>
                      {r.private && <Badge tone="hazard">{t("private")}</Badge>}
                      {r.archived && <Badge tone="muted">Archived</Badge>}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                      {r.description || "—"}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[12px] text-muted">
                      {r.language && (
                        <span className="flex items-center gap-1.5">
                          <FileIcon name={`x.${r.language.toLowerCase()}`} size={13} />
                          {r.language}
                        </span>
                      )}
                      <span className="tabular flex items-center gap-1.5">
                        <Star size={13} /> {r.stargazers_count}
                      </span>
                      <span className="tabular flex items-center gap-1.5">
                        <GitFork size={13} /> {r.forks_count}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} /> {relativeTime(r.pushed_at, locale)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <Card className="overflow-hidden">
            <div
              className="h-24 w-full bg-cover bg-center"
              style={{ backgroundImage: `url(${asset("images/texture.jpg")})` }}
              aria-hidden="true"
            />
            <div className="p-5">
              <div className="stencil-rule">
                <span className="label text-muted">{t("workspace")}</span>
              </div>
              <h3 className="display mt-3 text-[19px]">{t("projectEditor")}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{t("dropSub")}</p>
              <Link href="/editor" className="mt-4 block">
                <Button variant="dark" className="w-full">
                  {t("editor")} <ArrowRight size={15} />
                </Button>
              </Link>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="display text-[17px]">{t("notifications")}</h3>
            <div className="mt-4 space-y-3">
              {activity.length === 0 && <p className="text-[13px] text-muted">—</p>}
              {activity.map((a, i) => (
                <div key={i} className="flex gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.unread ? "bg-hazard" : "bg-line-2"}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">{a.title}</p>
                    <p className="tabular truncate text-[11px] text-muted">
                      {a.repo} · {relativeTime(a.at, locale)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Landing() {
  const t = useT();
  return (
    <div className="pb-10">
      {/* hero */}
      <section className="relative mt-6 overflow-hidden rounded-[22px] border border-line">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${asset("images/desk.jpg")})` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-paper via-paper/85 to-paper/40" />
        <div className="relative px-6 py-14 sm:px-12 sm:py-20 lg:py-24">
          <div className="stencil-rule">
            <span className="label text-hazard">Git Shit / v1.0</span>
          </div>
          <h1 className="display mt-5 max-w-[13ch] text-[clamp(2.9rem,8vw,5.6rem)]">
            {t("heroTitle1")} <span className="text-hazard">{t("heroTitle2")}</span> {t("heroTitle3")}
          </h1>
          <p className="mt-6 max-w-[52ch] text-[16px] leading-[1.75] text-ink-2 sm:text-[17px]">{t("heroLead")}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/connect">
              <Button variant="primary" size="lg">
                {t("connectCta")} <ArrowRight size={17} />
              </Button>
            </Link>
            <Link href="/editor">
              <Button variant="outline" size="lg">
                {t("demoCta")}
              </Button>
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3">
            {[
              { icon: ShieldCheck, text: "Token stays in your browser" },
              { icon: Smartphone, text: "Device flow ready" },
              { icon: Plug, text: "No server, no database" },
            ].map((f) => (
              <span key={f.text} className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
                <f.icon size={15} className="text-hazard" />
                {f.text}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* features */}
      <section className="mt-20">
        <div className="stencil-rule">
          <span className="label text-muted">{t("features")}</span>
        </div>
        <h2 className="display mt-4 max-w-[18ch] text-[clamp(1.9rem,4vw,2.9rem)]">
          Everything GitHub has. Plus the things it should.
        </h2>

        <div className="mt-10 grid gap-px overflow-hidden rounded-[16px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.article
              key={f.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: (i % 3) * 0.07 }}
              className="group bg-card p-7 transition-colors hover:bg-paper-2/70"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-[11px] border border-line-2 bg-paper-2 text-hazard transition-colors group-hover:border-hazard group-hover:bg-hazard group-hover:text-white">
                <f.icon size={19} />
              </div>
              <h3 className="display mt-5 text-[18px]">{f.title}</h3>
              <p className="mt-2.5 text-[13.5px] leading-[1.75] text-muted">{f.body}</p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* connect strip */}
      <section className="relative mt-16 overflow-hidden rounded-[18px] bg-ink px-8 py-12 text-paper sm:px-12">
        <div className="hazard-bar absolute inset-x-0 top-0 h-[6px] opacity-90" />
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <span className="label text-hazard">4 ways in</span>
            <h2 className="display mt-4 max-w-[20ch] text-[clamp(1.8rem,3.5vw,2.6rem)] text-paper">
              Connect the way you want — token, OAuth, device flow or one tap.
            </h2>
          </div>
          <Link href="/connect">
            <Button variant="primary" size="lg">
              {t("connectCta")} <ArrowRight size={17} />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
