"use client";

import { useEffect } from "react";
import { useApp } from "@/lib/store";
import { Shell } from "./Shell";
import { Toaster } from "./ui";

export function Providers({ children }: { children: React.ReactNode }) {
  const theme = useApp((s) => s.theme);
  const locale = useApp((s) => s.locale);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = locale;
  }, [theme, locale]);

  return (
    <Shell>
      {children}
      <Toaster />
    </Shell>
  );
}
