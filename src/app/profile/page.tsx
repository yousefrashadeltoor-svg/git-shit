"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MapPin, Link2, Building2, Calendar, Star, GitFork, Pencil, Check, Users } from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { asset } from "@/lib/asset";
import { Badge, Button, Card, Field, Modal, Spinner, Stat, inputCls } from "@/components/ui";
import { FileIcon } from "@/components/FileIcon";
import { getUser, getUserRepos, listOrgs, updateMe, gh, formatDate, relativeTime, type Repo } from "@/lib/github";

export default function ProfilePage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ProfileInner />
    </Suspense>
  );
}

function ProfileInner() {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const me = useApp((s) => s.user);
  const token = useApp((s) => s.token);
  const setUser = useApp((s) => s.setUser);
  const toast = useApp((s) => s.toast);
  const params = useSearchParams();
  const login = params.get("user") || me?.login || "";

  const [profile, setProfile] = useState(me);
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [orgs, setOrgs] = useState<{ login: string; avatar_url: string }[]>([]);
  const [events, setEvents] = useState<{ type: string; repo: { name: string }; created_at: string; payload?: { commits?: { message: string }[]; action?: string } }[]>([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", bio: "", company: "", blog: "", location: "", email: "", twitter_username: "" });

  const isMe = me?.login === login;

  useEffect(() => {
    if (!token || !login) return;
    if (!isMe) {
      getUser(login).then(setProfile).catch(() => setProfile(null));
    }
    getUserRepos(login, 12).then(setRepos).catch(() => setRepos([]));
    gh<unknown[]>(`/users/${login}/events/public?per_page=12`)
      .then((e) => setEvents(e as never))
      .catch(() => setEvents([]));
    if (isMe) listOrgs().then(setOrgs).catch(() => setOrgs([]));
  }, [login, token, isMe]);

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || "",
        bio: profile.bio || "",
        company: profile.company || "",
        blog: profile.blog || "",
        location: profile.location || "",
        email: profile.email || "",
        twitter_username: profile.twitter_username || "",
      });
    }
  }, [profile]);

  if (!profile) return <Spinner label={t("loading")} />;

  const pinned = (repos || []).slice(0, 6);

  return (
    <div className="py-10">
      {/* banner */}
      <div className="relative h-44 overflow-hidden rounded-[18px] border border-line">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${asset("images/texture.jpg")})` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/20 to-transparent" />
        <div className="absolute bottom-5 start-6 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.avatar_url}
            alt={profile.login}
            className="h-[92px] w-[92px] rounded-[18px] border-4 border-card object-cover shadow-xl"
          />
          <div>
            <h1 className="display text-[clamp(1.6rem,3.6vw,2.3rem)] text-paper">
              {profile.name || profile.login}
            </h1>
            <p className="tabular text-[13px] text-paper/80">@{profile.login}</p>
          </div>
        </div>
        {isMe && (
          <Button variant="outline" size="sm" className="absolute bottom-5 end-6 bg-card" onClick={() => setEditing(true)}>
            <Pencil size={14} /> {t("edit")}
          </Button>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[320px_1fr]">
        {/* sidebar */}
        <aside className="space-y-6">
          <div>
            {profile.bio && <p className="text-[14px] leading-[1.8] text-ink-2">{profile.bio}</p>}
            <div className="mt-5 space-y-2.5 text-[13px]">
              {profile.company && (
                <p className="flex items-center gap-2.5 text-ink-2">
                  <Building2 size={15} className="text-muted" /> {profile.company}
                </p>
              )}
              {profile.location && (
                <p className="flex items-center gap-2.5 text-ink-2">
                  <MapPin size={15} className="text-muted" /> {profile.location}
                </p>
              )}
              {profile.blog && (
                <p className="flex items-center gap-2.5">
                  <Link2 size={15} className="text-muted" />
                  <a href={profile.blog} target="_blank" rel="noreferrer" className="text-tech hover:underline">
                    {profile.blog.replace(/^https?:\/\//, "")}
                  </a>
                </p>
              )}
              <p className="flex items-center gap-2.5 text-ink-2">
                <Calendar size={15} className="text-muted" /> {t("created")} {formatDate(profile.created_at, locale)}
              </p>
              <p className="flex items-center gap-2.5 text-ink-2">
                <Users size={15} className="text-muted" />
                <Link href={`/search?q=${profile.login}&type=users`} className="tabular">
                  <strong>{profile.followers}</strong> {t("followers")} · <strong>{profile.following}</strong> {t("following")}
                </Link>
              </p>
            </div>
          </div>

          {orgs.length > 0 && (
            <Card className="p-5">
              <div className="stencil-rule">
                <span className="label text-muted">Organizations</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {orgs.map((o) => (
                  <Link key={o.login} href={`/search?q=${o.login}&type=users`} title={o.login}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={o.avatar_url} alt={o.login} className="h-9 w-9 rounded-lg border border-line transition-transform hover:scale-105" />
                  </Link>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <div className="stencil-rule">
              <span className="label text-muted">{t("contributions")}</span>
            </div>
            <div className="mt-4 grid grid-cols-[repeat(26,1fr)] gap-[3px]">
              {Array.from({ length: 26 * 7 }).map((_, i) => {
                const seed = (i * 37 + profile.id) % 11;
                const level = seed < 4 ? 0 : seed < 7 ? 1 : seed < 9 ? 2 : 3;
                return (
                  <span
                    key={i}
                    className="aspect-square rounded-[2px]"
                    style={{
                      backgroundColor:
                        level === 0 ? "var(--color-line)" : level === 1 ? "#FFB49E" : level === 2 ? "#FF7A56" : "var(--color-hazard)",
                    }}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted">
              Less
              {[0, 1, 2, 3].map((l) => (
                <span
                  key={l}
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: l === 0 ? "var(--color-line)" : l === 1 ? "#FFB49E" : l === 2 ? "#FF7A56" : "var(--color-hazard)" }}
                />
              ))}
              More
            </div>
          </Card>
        </aside>

        {/* main */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-[20px]">{t("pinned")}</h2>
            <div className="flex items-center gap-6">
              <Stat value={profile.public_repos} label={t("repos")} />
              <Stat value={profile.followers} label={t("followers")} />
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {pinned.map((r) => (
              <Card key={r.id} className="p-5 transition-colors hover:border-line-2">
                <div className="flex items-start gap-3">
                  <FileIcon name={`x.${(r.language || "text").toLowerCase()}`} size={18} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/repo?repo=${r.full_name}`} className="truncate text-[14.5px] font-semibold text-tech hover:underline">
                      {r.name}
                    </Link>
                    <p className="mt-1.5 line-clamp-2 min-h-[36px] text-[12.5px] leading-relaxed text-muted">
                      {r.description || "—"}
                    </p>
                    <div className="mt-3 flex items-center gap-4 text-[11.5px] text-muted">
                      {r.language && <span>{r.language}</span>}
                      <span className="flex items-center gap-1">
                        <Star size={12} /> <span className="tabular">{r.stargazers_count}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <GitFork size={12} /> <span className="tabular">{r.forks_count}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <h2 className="display mt-10 text-[20px]">{t("overview")}</h2>
          <Card className="mt-4 overflow-hidden">
            {events.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted">No recent public activity.</p>
            ) : (
              events.map((e, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-line px-5 py-3.5 last:border-b-0">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-hazard" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px]">
                      <strong>{e.payload?.action || e.type.replace("Event", "")}</strong> in{" "}
                      <span className="tabular text-tech">{e.repo.name}</span>
                    </p>
                    <p className="mt-1 truncate text-[11px] text-muted">
                      {e.payload?.commits?.[0]?.message?.split("\n")[0] || relativeTime(e.created_at, locale)}
                    </p>
                  </div>
                  <span className="ms-auto shrink-0 tabular text-[11px] text-muted">{relativeTime(e.created_at, locale)}</span>
                </div>
              ))
            )}
          </Card>
        </section>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title={t("saveProfile")}>
        <div className="space-y-4">
          <Field label={t("name")}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
          </Field>
          <Field label={t("bio")}>
            <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} className={inputCls} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("company")}>
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={inputCls} />
            </Field>
            <Field label={t("location")}>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputCls} />
            </Field>
            <Field label={t("blog")}>
              <input value={form.blog} onChange={(e) => setForm({ ...form, blog: e.target.value })} className={inputCls} />
            </Field>
            <Field label="X / Twitter">
              <input value={form.twitter_username} onChange={(e) => setForm({ ...form, twitter_username: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <Button
            variant="primary"
            onClick={async () => {
              try {
                const updated = await updateMe({
                  name: form.name || null,
                  bio: form.bio || null,
                  company: form.company || null,
                  blog: form.blog || null,
                  location: form.location || null,
                  twitter_username: form.twitter_username || null,
                });
                setUser(updated);
                setProfile(updated);
                setEditing(false);
                toast(t("profileSaved"));
              } catch (e) {
                toast((e as Error).message, "err");
              }
            }}
          >
            <Check size={15} /> {t("saveProfile")}
          </Button>
        </div>
      </Modal>

      <div className="mt-8">
        <Badge tone="muted">
          {isMe ? "This is you" : "Viewing"} · {profile.type}
        </Badge>
      </div>
    </div>
  );
}
