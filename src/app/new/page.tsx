"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, BookOpen, FileCode2, Scale, Lock, Globe, Loader2, Sparkles } from "lucide-react";
import { useApp, useT } from "@/lib/store";
import { Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { createRepo, getRepo, encodeB64, commitFiles } from "@/lib/github";

const LICENSES = [
  { key: "", name: "No license" },
  { key: "mit", name: "MIT License" },
  { key: "apache-2.0", name: "Apache License 2.0" },
  { key: "gpl-3.0", name: "GNU GPLv3" },
  { key: "bsd-3-clause", name: "BSD 3-Clause" },
  { key: "mpl-2.0", name: "Mozilla Public License 2.0" },
  { key: "unlicense", name: "The Unlicense" },
];

const GITIGNORES = ["", "Node", "Python", "Java", "Go", "Rust", "C++", "Unity", "macOS", "Windows", "VisualStudioCode"];

export default function NewRepoPage() {
  const t = useT();
  const router = useRouter();
  const user = useApp((s) => s.user);
  const token = useApp((s) => s.token);
  const toast = useApp((s) => s.toast);

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [vis, setVis] = useState<"public" | "private">("public");
  const [readme, setReadme] = useState(true);
  const [gitignore, setGitignore] = useState("");
  const [license, setLicense] = useState("");
  const [topics, setTopics] = useState("");
  const [homepage, setHomepage] = useState("");
  const [initBranch, setInitBranch] = useState("main");
  const [readmeBody, setReadmeBody] = useState("");
  const [nameState, setNameState] = useState<"idle" | "checking" | "ok" | "taken">("idle");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) router.push("/connect");
  }, [token, router]);

  useEffect(() => {
    if (!user || !name.trim()) {
      setNameState("idle");
      return;
    }
    setNameState("checking");
    const id = setTimeout(async () => {
      try {
        await getRepo(user.login, name.trim());
        setNameState("taken");
      } catch {
        setNameState("ok");
      }
    }, 550);
    return () => clearTimeout(id);
  }, [name, user]);

  useEffect(() => {
    setReadmeBody(`# ${name || "project"}\n\n${desc || "Describe your project here."}\n\n## Getting started\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n`);
  }, [name, desc]);

  async function create() {
    if (!user) return;
    setBusy(true);
    try {
      const repo = await createRepo({
        name: name.trim(),
        description: desc.trim() || undefined,
        private: vis === "private",
        auto_init: false,
        homepage: homepage.trim() || undefined,
      });
      // seed README / .gitignore / LICENSE through one atomic commit
      const files: { path: string; text?: string; base64?: string }[] = [];
      if (readme) files.push({ path: "README.md", text: readmeBody });
      if (gitignore) files.push({ path: ".gitignore", text: `# ${gitignore} .gitignore\nbuild/\ndist/\nnode_modules/\n.env\n.DS_Store\n` });
      if (license) files.push({ path: "LICENSE", text: licenseText(license, user.name || user.login) });
      if (files.length) await commitFiles(user.login, repo.name, initBranch, "chore: initialize repository", files as never);
      toast("Repository created");
      router.push(`/repo?repo=${user.login}/${repo.name}`);
    } catch (e) {
      toast((e as Error).message, "err");
      setBusy(false);
    }
  }

  const canContinue = name.trim().length > 0 && nameState !== "taken" && nameState !== "checking";

  return (
    <div className="py-10">
      <div className="stencil-rule">
        <span className="label text-hazard">
          {t("newRepo")} / {t("step")} {step} of 2
        </span>
      </div>
      <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.2rem)]">
        {step === 1 ? "Create a new repository" : t("customize")}
      </h1>
      <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-muted">
        {step === 1
          ? "A repository contains all project files, including the revision history."
          : "Give it a README, a .gitignore and a license — then take one last look before it goes live."}
      </p>

      {/* progress */}
      <div className="mt-8 flex items-center gap-3">
        {[1, 2].map((s) => (
          <div key={s} className="flex flex-1 items-center gap-3">
            <span
              className={clsx(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-bold",
                step >= s ? "bg-hazard text-white" : "bg-paper-2 text-muted"
              )}
            >
              {step > s ? <Check size={14} /> : s}
            </span>
            <span className="h-[3px] flex-1 rounded-full bg-line">
              <span
                className={clsx("block h-full rounded-full bg-hazard transition-all duration-500", step >= s ? "w-full" : "w-0")}
              />
            </span>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-6 sm:p-8">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t("owner")}>
                    <div className={clsx(inputCls, "flex items-center gap-2 bg-paper-2")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={user?.avatar_url} alt="" className="h-5 w-5 rounded-full" />
                      <span className="text-[13.5px]">{user?.login}</span>
                    </div>
                  </Field>
                  <Field
                    label={t("name")}
                    hint={
                      nameState === "taken"
                        ? "✕ This name is already taken"
                        : nameState === "ok"
                        ? "✓ Available"
                        : "Great repository names are short and memorable."
                    }
                  >
                    <div className="relative">
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value.replace(/\s+/g, "-"))}
                        placeholder="awesome-project"
                        className={inputCls}
                        autoFocus
                      />
                      {nameState === "checking" && (
                        <Loader2 size={15} className="absolute end-3 top-1/2 -translate-y-1/2 animate-spin text-muted" />
                      )}
                      {nameState === "ok" && (
                        <Check size={16} className="absolute end-3 top-1/2 -translate-y-1/2 text-mint" />
                      )}
                    </div>
                  </Field>
                </div>

                <Field label={t("description")} className="mt-5">
                  <input
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="What does this project do?"
                    className={inputCls}
                  />
                </Field>

                <div className="mt-6">
                  <span className="label mb-3 block text-muted">Visibility</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(["public", "private"] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => setVis(v)}
                        className={clsx(
                          "flex items-start gap-3 rounded-[12px] border p-4 text-start transition-all",
                          vis === v ? "border-hazard bg-hazard-soft" : "border-line hover:border-line-2"
                        )}
                      >
                        {v === "public" ? <Globe size={19} className="mt-0.5" /> : <Lock size={19} className="mt-0.5" />}
                        <span>
                          <span className="block text-[14px] font-semibold capitalize">{t(v)}</span>
                          <span className="mt-1 block text-[12px] leading-relaxed text-muted">
                            {v === "public"
                              ? "Anyone on the internet can see this repository."
                              : "You choose who can see and commit to this repository."}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Field label="Homepage (optional)">
                    <input value={homepage} onChange={(e) => setHomepage(e.target.value)} placeholder="https://…" className={inputCls} />
                  </Field>
                  <Field label="Topics" hint="Comma separated — helps people discover your project">
                    <input value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="nextjs, tooling, api" className={inputCls} />
                  </Field>
                </div>

                <div className="mt-8 flex justify-end">
                  <Button variant="primary" disabled={!canContinue} onClick={() => setStep(2)}>
                    {t("next")} <ArrowRight size={16} />
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Initial branch">
                    <input value={initBranch} onChange={(e) => setInitBranch(e.target.value)} className={inputCls} />
                  </Field>
                  <Field label={t("license")}>
                    <select value={license} onChange={(e) => setLicense(e.target.value)} className={inputCls}>
                      {LICENSES.map((l) => (
                        <option key={l.key} value={l.key}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field label={t("addGitignore")} className="mt-5">
                  <select value={gitignore} onChange={(e) => setGitignore(e.target.value)} className={inputCls}>
                    {GITIGNORES.map((g) => (
                      <option key={g} value={g}>
                        {g || "None"}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="mt-6 space-y-3">
                  <button
                    onClick={() => setReadme(!readme)}
                    className="flex w-full items-center gap-3 rounded-[12px] border border-line p-4 text-start transition-colors hover:border-line-2"
                  >
                    <span
                      className={clsx(
                        "grid h-5 w-5 place-items-center rounded-[6px] border",
                        readme ? "border-hazard bg-hazard text-white" : "border-line-2"
                      )}
                    >
                      {readme && <Check size={13} />}
                    </span>
                    <BookOpen size={18} className="text-muted" />
                    <span>
                      <span className="block text-[14px] font-semibold">{t("addReadme")}</span>
                      <span className="block text-[12px] text-muted">Lets people immediately understand your project.</span>
                    </span>
                  </button>

                  {readme && (
                    <Field label="README content">
                      <textarea
                        value={readmeBody}
                        onChange={(e) => setReadmeBody(e.target.value)}
                        rows={8}
                        className={clsx(inputCls, "font-mono text-[12.5px] leading-relaxed")}
                      />
                    </Field>
                  )}
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft size={16} /> {t("back")}
                  </Button>
                  <Button variant="primary" size="lg" loading={busy} onClick={create}>
                    <Sparkles size={17} /> {t("createRepo")}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* live preview */}
        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <div className="hazard-bar h-[5px] w-full opacity-90" />
            <div className="p-5">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={user?.avatar_url} alt="" className="h-6 w-6 rounded-full" />
                <span className="tabular text-[13px] text-muted">{user?.login}</span>
                <span className="text-muted">/</span>
                <span className="tabular truncate text-[15px] font-semibold text-tech">{name || "repository-name"}</span>
                <Badge tone="muted">{vis === "public" ? t("public") : t("private")}</Badge>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">{desc || "No description yet."}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {topics
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((topic) => (
                    <span key={topic} className="rounded-full bg-hazard-soft px-2.5 py-1 text-[11px] text-hazard-2">
                      {topic}
                    </span>
                  ))}
              </div>
              <div className="mt-5 space-y-2 border-t border-line pt-4 text-[12px] text-muted">
                {[
                  { icon: BookOpen, on: readme, label: "README.md" },
                  { icon: FileCode2, on: !!gitignore, label: gitignore ? `.gitignore (${gitignore})` : ".gitignore" },
                  { icon: Scale, on: !!license, label: license ? LICENSES.find((l) => l.key === license)?.name || "LICENSE" : "LICENSE" },
                ].map((row) => (
                  <div key={row.label} className={clsx("flex items-center gap-2", row.on ? "text-ink" : "opacity-40")}>
                    <row.icon size={14} />
                    <span className="tabular">{row.label}</span>
                    {row.on && <Check size={13} className="ms-auto text-mint" />}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="stencil-rule">
              <span className="label text-muted">Before you publish</span>
            </div>
            <ul className="mt-4 space-y-2.5 text-[12.5px] leading-relaxed text-muted">
              <li>• The repository is created under <strong className="tabular text-ink">{user?.login}</strong>.</li>
              <li>• Everything is pushed as a single atomic commit on <strong className="tabular text-ink">{initBranch}</strong>.</li>
              <li>• You can rename it, archive it or delete it any time from the repository settings.</li>
            </ul>
            <Link href="/repositories" className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-tech hover:underline">
              <ArrowLeft size={13} /> {t("repos")}
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function licenseText(key: string, author: string): string {
  const year = new Date().getFullYear();
  switch (key) {
    case "mit":
      return `MIT License\n\nCopyright (c) ${year} ${author}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.`;
    case "apache-2.0":
      return `Apache License 2.0\n\nCopyright ${year} ${author}\n\nLicensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at\n\n    http://www.apache.org/licenses/LICENSE-2.0\n\nUnless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.`;
    case "gpl-3.0":
      return `GNU GENERAL PUBLIC LICENSE\nVersion 3, 29 June 2007\n\nCopyright (C) ${year} ${author}\n\nThis program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.`;
    case "unlicense":
      return `This is free and unencumbered software released into the public domain.\n\nAnyone is free to copy, modify, publish, use, compile, sell, or distribute this software, either in source code form or as a compiled binary, for any purpose, commercial or non-commercial, and by any means.`;
    default:
      return `Copyright (c) ${year} ${author}. All rights reserved.\n\nRedistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:\n\n1. Redistributions of source code must retain the above copyright notice.\n2. Redistributions in binary form must reproduce the above copyright notice in the documentation.\n3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products.`;
  }
}
