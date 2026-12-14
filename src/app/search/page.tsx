"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { clsx } from "clsx";
import { Search as SearchIcon, Star, GitFork, Code2, FolderGit2, Users } from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Card, EmptyState, Spinner, inputCls } from "@/components/ui";
import { FileIcon } from "@/components/FileIcon";
import { searchRepos, searchUsers, gh, type Repo } from "@/lib/github";
import { langColor } from "@/lib/files";

type Tab = "repositories" | "users" | "code";

export default function SearchPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <SearchInner />
    </Suspense>
  );
}

function SearchInner() {
  const t = useT();
  const locale = useApp((s) => s.locale);
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const tab = (params.get("type") as Tab) || "repositories";

  const [term, setTerm] = useState(q);
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [users, setUsers] = useState<{ login: string; avatar_url: string; html_url: string; type: string }[]>([]);
  const [code, setCode] = useState<{ name: string; path: string; html_url: string; repository: Repo }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => setTerm(q), [q]);

  useEffect(() => {
    if (!q.trim()) return;
    setLoading(true);
    const run = async () => {
      try {
        if (tab === "repositories") {
          const r = await searchRepos(q);
          setRepos(r.items);
        } else if (tab === "users") {
          const u = await searchUsers(q);
          setUsers(u.items as never);
        } else {
          const c = await gh<{ items: { name: string; path: string; html_url: string; repository: Repo }[] }>(
            `/search/code?q=${encodeURIComponent(q)}&per_page=20`
          );
          setCode(c.items);
        }
      } catch {
        setRepos([]);
        setUsers([]);
        setCode([]);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [q, tab]);

  return (
    <div className="py-10">
      <div className="stencil-rule">
        <span className="label text-hazard">Explore</span>
      </div>
      <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.2rem)]">{t("search")}</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/search?q=${encodeURIComponent(term)}&type=${tab}`);
        }}
        className="relative mt-7 max-w-2xl"
      >
        <SearchIcon size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className={clsx(inputCls, "h-12 ps-11 text-[15px]")}
          autoFocus
        />
      </form>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {(
          [
            { k: "repositories" as Tab, label: t("repos"), icon: FolderGit2 },
            { k: "users" as Tab, label: t("profile"), icon: Users },
            { k: "code" as Tab, label: t("code"), icon: Code2 },
          ]
        ).map((x) => (
          <button
            key={x.k}
            onClick={() => router.push(`/search?q=${encodeURIComponent(q)}&type=${x.k}`)}
            className={clsx(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-[12.5px] font-medium transition-colors",
              tab === x.k ? "border-hazard bg-hazard text-white" : "border-line-2 text-muted hover:border-ink hover:text-ink"
            )}
          >
            <x.icon size={14} /> {x.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading ? (
          <Spinner label={t("loading")} />
        ) : !q ? (
          <EmptyState title="Search GitHub" hint="Look up repositories, people and code — results come live from the GitHub API." />
        ) : tab === "repositories" ? (
          (repos || []).length === 0 ? (
            <EmptyState title={`No results for “${q}”`} hint="Try a different keyword, or search for code instead." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {repos?.map((r) => (
                <Card key={r.id} className="p-5 transition-colors hover:border-line-2">
                  <div className="flex items-start gap-3">
                    <FileIcon name={`x.${(r.language || "text").toLowerCase()}`} size={18} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/repo?repo=${r.full_name}`} className="truncate text-[14.5px] font-semibold text-tech hover:underline">
                        {r.full_name}
                      </Link>
                      <p className="mt-1.5 line-clamp-2 min-h-[36px] text-[12.5px] leading-relaxed text-muted">
                        {r.description || "—"}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px] text-muted">
                        {r.language && (
                          <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: langColor[r.language] || "#7A7167" }} />
                            {r.language}
                          </span>
                        )}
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
          )
        ) : tab === "users" ? (
          users.length === 0 ? (
            <EmptyState title={`No people matching “${q}”`} hint="Try another username." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {users.map((u) => (
                <Card key={u.login} className="p-5 text-center transition-colors hover:border-line-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u.avatar_url} alt={u.login} className="mx-auto h-16 w-16 rounded-full border border-line" />
                  <p className="mt-3 truncate text-[14px] font-semibold">{u.login}</p>
                  <Badge tone="muted" className="mt-2">
                    {u.type}
                  </Badge>
                  <Link href={`/profile?user=${u.login}`} className="mt-3 block text-[12px] font-medium text-tech hover:underline">
                    {t("profile")}
                  </Link>
                </Card>
              ))}
            </div>
          )
        ) : code.length === 0 ? (
          <EmptyState title={`No code matching “${q}”`} hint="Code search needs a token with the 'repo' scope." />
        ) : (
          <Card className="overflow-hidden">
            {code.map((c, i) => (
              <a
                key={i}
                href={c.html_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 border-b border-line px-5 py-3.5 last:border-b-0 transition-colors hover:bg-paper-2/60"
              >
                <FileIcon name={c.name} size={17} />
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-medium">{c.path}</p>
                  <p className="tabular truncate text-[11px] text-muted">{c.repository.full_name}</p>
                </div>
              </a>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
