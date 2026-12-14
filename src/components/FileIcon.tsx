"use client";

import { fileMeta } from "@/lib/files";

/**
 * Hand-drawn file-type marks. Each glyph is inline SVG path data so it scales,
 * reverses and stays legible from 14px up. Brand marks follow the official
 * construction (shield, square badge, atom, whale) with their real brand hues.
 */

const COLORS: Record<string, string> = {
  js: "#F7DF1E",
  ts: "#3178C6",
  react: "#61DAFB",
  json: "#CBCB41",
  html: "#E34C26",
  css: "#264DE4",
  sass: "#CC6699",
  less: "#2A4F8E",
  markdown: "#1B4DFF",
  python: "#3776AB",
  ruby: "#CC342D",
  php: "#777BB4",
  java: "#E76F00",
  kotlin: "#7F52FF",
  go: "#00ADD8",
  rust: "#DEA584",
  c: "#6E7B8B",
  cpp: "#F34B7D",
  csharp: "#68217A",
  swift: "#F05138",
  scala: "#DC322F",
  dart: "#0175C2",
  lua: "#2C2D72",
  r: "#276DC3",
  shell: "#4EAA25",
  powershell: "#012456",
  yaml: "#CB171E",
  config: "#7A7167",
  xml: "#E37933",
  svg: "#FFB13B",
  vue: "#41B883",
  svelte: "#FF3E00",
  sql: "#E38C00",
  graphql: "#E10098",
  prisma: "#2D3748",
  sheet: "#217346",
  doc: "#2B579A",
  slide: "#D24726",
  pdf: "#E0242B",
  image: "#8B5CF6",
  video: "#FF4A1C",
  audio: "#1F8F5F",
  archive: "#B8860B",
  font: "#3A342D",
  lock: "#B8860B",
  git: "#F05033",
  docker: "#2496ED",
  make: "#6E7B8B",
  text: "#7A7167",
};

type Glyph = (fill: string) => React.ReactNode;

const GLYPHS: Record<string, Glyph> = {
  js: () => (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#F7DF1E" />
      <path d="M10.2 9.6v5.1c0 1.5-.75 2.3-2.1 2.3-1.1 0-1.75-.55-2.1-1.2l1.2-.75c.2.4.45.7.9.7.5 0 .8-.25.8-.95V9.6h1.3Z" fill="#14120F" />
      <path d="M18.4 16.3c-.85 0-1.4-.4-1.7-.95l1.15-.7c.2.35.5.6.95.6.45 0 .75-.2.75-.55 0-.4-.3-.55-.9-.75l-.45-.15c-1-.35-1.65-.8-1.65-1.75 0-.9.65-1.55 1.7-1.55.95 0 1.6.4 1.95 1.2l-1.1.7c-.15-.35-.4-.55-.8-.55s-.65.25-.65.5c0 .35.25.5.8.7l.45.15c1.15.4 1.8.85 1.8 1.8 0 1-.8 1.7-2.05 1.7Z" fill="#14120F" />
    </>
  ),
  ts: () => (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#3178C6" />
      <path d="M8.4 9.5h6v1.6h-2.2v6.4H10.5v-6.4H8.3V9.5Z" fill="#fff" />
      <path d="M17.6 15.6c-.75.45-1.55.75-2.35.75-.9 0-1.4-.4-1.4-1.05 0-.6.4-.9 1.2-1.15l.7-.2c.55-.15.85-.4.85-.85 0-.55-.5-.95-1.35-.95-.7 0-1.35.25-1.9.65l-.5-1.2c.7-.5 1.6-.8 2.55-.8 1.5 0 2.5.7 2.5 1.8 0 .65-.4 1.1-1.2 1.35l-.7.2c-.55.15-.85.4-.85.85 0 .5.5.85 1.35.85.65 0 1.25-.2 1.75-.55l.5 1.15Z" fill="#fff" />
    </>
  ),
  react: () => (
    <>
      <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
      <g stroke="#61DAFB" strokeWidth="1.35" fill="none">
        <ellipse cx="12" cy="12" rx="9.2" ry="3.7" />
        <ellipse cx="12" cy="12" rx="9.2" ry="3.7" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.2" ry="3.7" transform="rotate(120 12 12)" />
      </g>
    </>
  ),
  json: () => (
    <>
      <path d="M9.4 4.5c-2 0-2.4 1-2.4 2.6v2.2c0 1.3-.5 2-1.9 2.1v1.2c1.4.1 1.9.8 1.9 2.1v2.2c0 1.6.4 2.6 2.4 2.6v-1.3c-.9 0-1.1-.5-1.1-1.4v-2.2c0-1.1-.35-1.85-1.3-2.1v-.05c.95-.25 1.3-1 1.3-2.1V8.3c0-.9.2-1.4 1.1-1.4V4.5Z" fill="#CBCB41" />
      <path d="M14.6 4.5c2 0 2.4 1 2.4 2.6v2.2c0 1.3.5 2 1.9 2.1v1.2c-1.4.1-1.9.8-1.9 2.1v2.2c0 1.6-.4 2.6-2.4 2.6v-1.3c.9 0 1.1-.5 1.1-1.4v-2.2c0-1.1.35-1.85 1.3-2.1v-.05c-.95-.25-1.3-1-1.3-2.1V8.3c0-.9-.2-1.4-1.1-1.4V4.5Z" fill="#CBCB41" />
    </>
  ),
  html: () => (
    <>
      <path d="M4 3h16l-1.45 16.1L12 21.3l-6.55-2.2L4 3Z" fill="#E34C26" />
      <path d="M12 5.2v13.9l5.3-1.8L18.5 5.2H12Z" fill="#EF6C3B" />
      <path d="M8.4 8h7.2l-.2 1.9H10.4l.15 1.9h4.7l-.4 4.3-2.75.85-2.75-.85-.15-1.7h1.7l.1.9 1.1.35 1.1-.35.15-1.6H8.7L8.4 8Z" fill="#fff" />
    </>
  ),
  css: () => (
    <>
      <path d="M4 3h16l-1.45 16.1L12 21.3l-6.55-2.2L4 3Z" fill="#264DE4" />
      <path d="M12 5.2v13.9l5.3-1.8L18.5 5.2H12Z" fill="#4A6EF5" />
      <path d="m8.2 8 .35 4h7.2l-.25 2.3-2.25.7-2.25-.7-.15-1.4H8.85l.3 3.35 2.85.9 2.85-.9.35-3.9H9.25L8.2 8Z" fill="#fff" />
    </>
  ),
  python: () => (
    <>
      <path d="M11.9 2.5c-2 0-3.5.7-3.5 2.4v1.9h3.6v.6H6.6c-1.8 0-3 1.1-3 3.1 0 1.9 1 3.1 2.5 3.5 1 .25 2 .3 3.2-.25v-2.1c0-1.7 1.4-2.9 3.1-2.9h3.1c1.4 0 2.5-1 2.5-2.4V4.9c0-1.5-1.4-2.4-3.5-2.4h-2.6Zm-1.2 1.4c.45 0 .8.3.8.75 0 .45-.35.75-.8.75s-.8-.3-.8-.75.35-.75.8-.75Z" fill="#3776AB" />
      <path d="M12.1 21.5c2 0 3.5-.7 3.5-2.4v-1.9H12v-.6h5.4c1.8 0 3-1.1 3-3.1 0-1.9-1-3.1-2.5-3.5-1-.25-2-.3-3.2.25v2.1c0 1.7-1.4 2.9-3.1 2.9H8.5c-1.4 0-2.5 1-2.5 2.4v1.8c0 1.5 1.4 2.4 3.5 2.4h2.6Zm1.2-1.4c-.45 0-.8-.3-.8-.75 0-.45.35-.75.8-.75s.8.3.8.75-.35.75-.8.75Z" fill="#FFD43B" />
    </>
  ),
  markdown: () => (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2.5" fill="#1B4DFF" />
      <path d="M5.6 15.3V8.7h1.8l1.7 2.2 1.7-2.2h1.8v6.6h-2.2v-3.6l-1.3 1.7-1.3-1.7v3.6H5.6Z" fill="#fff" />
      <path d="M16.1 15.3v-4.1l1.9 2.2 1.9-2.2v4.1h2V8.7h-1.9l-2 2.3-2-2.3H14v6.6h2.1Z" fill="#fff" />
    </>
  ),
  svg: () => (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="#FFB13B" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#14120F" strokeWidth="1.6" />
      <path d="M6 12h12M12 6c2.6 2.6 2.6 9.4 0 12M12 6c-2.6 2.6-2.6 9.4 0 12" stroke="#14120F" strokeWidth="1.3" fill="none" />
    </>
  ),
  docker: () => (
    <>
      <path d="M3.5 11.2h2.4v2.3H3.5v-2.3Zm2.9 0h2.4v2.3H6.4v-2.3Zm2.9 0H11.7v2.3H9.3v-2.3Zm2.9 0h2.4v2.3h-2.4v-2.3Zm0-2.5h2.4V11h-2.4V8.7ZM9.3 8.7h2.4V11H9.3V8.7Zm2.9-2.5h2.4v2.3h-2.4V6.2Z" fill="#2496ED" />
      <path d="M21.2 10.4c-.55-.35-1.7-.5-2.6-.3-.1-1-.7-1.85-1.75-2.6l-.55-.35-.35.55c-.45.7-.65 1.6-.55 2.45.05.3.2.8.5 1.25-.35.2-.95.45-1.75.45H2.2l-.1.6c-.2 1.9.15 3.9 1.35 5.35 1.15 1.4 2.85 2.1 5.1 2.1 4.85 0 8.45-2.25 10.1-6.35.65.05 2 .05 2.7-1.35.05-.1.2-.4.25-.45l.1-.35-.6-.35Z" fill="#2496ED" />
    </>
  ),
  git: () => (
    <>
      <path d="M11.2 3.2 3.2 11.2a1.4 1.4 0 0 0 0 2l8 8a1.4 1.4 0 0 0 2 0l8-8a1.4 1.4 0 0 0 0-2l-8-8a1.4 1.4 0 0 0-2 0Z" fill="#F05033" />
      <circle cx="8.6" cy="8.6" r="1.8" fill="#fff" />
      <circle cx="15.4" cy="15.4" r="1.8" fill="#fff" />
      <circle cx="8.6" cy="15.4" r="1.8" fill="#fff" />
      <path d="M8.6 10.4v3.2M8.6 12h4.2a2.6 2.6 0 0 0 2.6-2.6V8.6" stroke="#fff" strokeWidth="1.3" fill="none" />
    </>
  ),
  rust: (fill) => (
    <>
      <circle cx="12" cy="12" r="8.6" fill={fill} />
      <path
        d="M8 8.6h5a1.9 1.9 0 0 1 0 3.8H8V8.6Zm0 3.8h1.9L12 16.6h2.2l-2.1-4.2"
        stroke="#14120F"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M12 3.4v2M12 18.6v2M3.4 12h2M18.6 12h2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M18.1 5.9l-1.4 1.4M7.3 16.7l-1.4 1.4" stroke={fill} strokeWidth="1.6" />
    </>
  ),
  go: (fill) => (
    <>
      <rect x="2.5" y="6.5" width="19" height="11" rx="2.5" fill={fill} />
      <path d="M6 10.6h3.4M5 12.4h3.4M6.4 14.2h2.4" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M13.4 15.6c1.7 0 2.9-1.2 2.9-3s-1.2-3-2.9-3c-1.6 0-2.8 1.2-2.8 3 0 1.9 1.2 3 2.8 3Zm0-1.4c-.8 0-1.3-.6-1.3-1.6 0-.9.5-1.6 1.3-1.6.8 0 1.3.6 1.3 1.6 0 1-.5 1.6-1.3 1.6Z" fill="#fff" />
    </>
  ),
  vue: (fill) => (
    <>
      <path d="M2 4h4.2L12 13.6 17.8 4H22L12 21 2 4Z" fill={fill} />
      <path d="M7.6 4h3L12 6.7 13.4 4h3L12 11.2 7.6 4Z" fill="#fff" opacity=".85" />
    </>
  ),
  svelte: (fill) => (
    <>
      <path d="M14.6 3.6 7.2 8c-1.6 1-2.5 2.9-2.1 4.8-.9.5-1.5 1.5-1.6 2.6-.1 1.8 1.1 3.4 2.9 3.8l7.4 1.6c1.9.4 3.9-.6 4.6-2.4.4-1 .3-2-.1-2.9.8-.6 1.3-1.5 1.3-2.5.1-1.8-1.1-3.4-2.9-3.8l-2.6-.6" fill={fill} />
      <path d="M9.7 18.9c-1 .2-2-.2-2.5-1.1-.2-.4-.2-.9-.1-1.3l.1-.4.1-.4.2.2c.7 1 2 1.5 3.2 1.2l5-1.1c.4-.1.8-.3 1-.6.3-.3.4-.7.4-1.1 0-.4-.2-.8-.4-1.1-.3-.3-.7-.5-1.1-.6l-5-1.1c-.4-.1-.8-.3-1-.6-.3-.3-.4-.7-.4-1.1 0-.5.2-1 .6-1.3 1-.6 2.2-.4 3 .4l.2.2 5 3.4c1 .7 1.7 1.7 1.8 2.9.1 1.2-.3 2.4-1.1 3.3l-.4.3-7.4 1.6Z" fill={fill} opacity=".8" />
    </>
  ),
  shell: (fill) => (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" fill={fill} />
      <path d="m6.5 9 3.2 2.6-3.2 2.6M12 15.6h5" stroke="#fff" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  yaml: (fill) => (
    <>
      <path d="M6 3.5h12v17H6z" fill="none" stroke={fill} strokeWidth="1.7" />
      <path d="M8.4 7.5h7.2M8.4 11h5M8.4 14.5h6.4M8.4 18h3.6" stroke={fill} strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  xml: (fill) => (
    <>
      <path d="M9 7.5 5 12l4 4.5M15 7.5l4 4.5-4 4.5" stroke={fill} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  sql: (fill) => (
    <>
      <ellipse cx="12" cy="6.5" rx="7.5" ry="2.8" fill={fill} />
      <path d="M4.5 6.5v11c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-11" stroke={fill} strokeWidth="1.8" fill="none" />
      <path d="M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8" stroke={fill} strokeWidth="1.8" fill="none" />
    </>
  ),
  graphql: (fill) => (
    <>
      <path d="m12 3 8 4.6v9.2L12 21.4 4 16.8V7.6L12 3Z" fill="none" stroke={fill} strokeWidth="1.6" />
      <path d="M4.4 7.8h15.2M4.4 16.2h15.2M12 3.2 20 16.6M12 3.2 4 16.6" stroke={fill} strokeWidth="1.2" />
    </>
  ),
  pdf: (fill) => (
    <>
      <path d="M6 3.5h7.5L19 9v11.5H6z" fill={fill} />
      <path d="M13.5 3.5V9H19" fill="none" stroke="#fff" strokeWidth="1.3" />
      <path d="M8.6 12.6h1.2c1.2 0 1.9.7 1.9 1.7 0 1-.7 1.7-1.9 1.7H8.6v-3.4Zm1.2 2.5c.5 0 .8-.3.8-.8s-.3-.8-.8-.8v1.6Zm3.4-2.5h1.1v1.1h.9v-1.1h1.1v3.4h-1.1v-1.3h-.9v1.3h-1.1v-3.4Z" fill="#fff" />
    </>
  ),
  image: (fill) => (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" fill={fill} />
      <circle cx="8.6" cy="9.6" r="1.7" fill="#fff" />
      <path d="m4.5 17 4.6-4.6 3 3 3.2-3.2 4.2 4.2v.6h-15V17Z" fill="#fff" opacity=".92" />
    </>
  ),
  video: (fill) => (
    <>
      <rect x="2.5" y="5" width="14" height="14" rx="2.5" fill={fill} />
      <path d="M16.5 11.2 21 8.4v7.2l-4.5-2.8v-1.6Z" fill={fill} />
      <path d="m9 8.8 4.2 3.2L9 15.2V8.8Z" fill="#fff" />
    </>
  ),
  audio: (fill) => (
    <>
      <circle cx="7" cy="16.5" r="3" fill={fill} />
      <circle cx="18" cy="14" r="3" fill={fill} />
      <path d="M10 16.5V7.2l8-1.9v11.2" stroke={fill} strokeWidth="1.9" fill="none" strokeLinecap="round" />
    </>
  ),
  archive: (fill) => (
    <>
      <path d="M5 3.5h14v17H5z" fill={fill} />
      <path d="M11 3.5h2v2.5h-2zM11 8.5h2v2.5h-2zM11 13.5h2v2.5h-2z" fill="#fff" opacity=".85" />
      <rect x="10" y="16.5" width="4" height="4" rx="1" fill="#fff" opacity=".85" />
    </>
  ),
  font: (fill) => (
    <>
      <path d="M5 20 12 4l7 16M7.6 15h8.8" stroke={fill} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  sheet: (fill) => (
    <>
      <path d="M6 3.5h8.5L19 8v12.5H6z" fill={fill} />
      <path d="M14.5 3.5V8H19" fill="none" stroke="#fff" strokeWidth="1.3" />
      <path d="M8.4 11h8.2M8.4 14h8.2M8.4 17h8.2M11.2 11v7.2M14 11v7.2" stroke="#fff" strokeWidth="1.1" />
    </>
  ),
  doc: (fill) => (
    <>
      <path d="M6 3.5h8.5L19 8v12.5H6z" fill={fill} />
      <path d="M14.5 3.5V8H19" fill="none" stroke="#fff" strokeWidth="1.3" />
      <path d="M8.6 11.5h7M8.6 14h7M8.6 16.5h4.6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  slide: (fill) => (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2" fill={fill} />
      <path d="M8 20.5 12 16.5l4 4" stroke={fill} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M6.5 8h6M6.5 11h11" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  lock: (fill) => (
    <>
      <rect x="5" y="10" width="14" height="10.5" rx="2.5" fill={fill} />
      <path d="M8 10V7.8a4 4 0 0 1 8 0V10" stroke={fill} strokeWidth="1.8" fill="none" />
      <circle cx="12" cy="15" r="1.6" fill="#fff" />
    </>
  ),
  text: (fill) => (
    <>
      <path d="M6 3.5h8.5L19 8v12.5H6z" fill="none" stroke={fill} strokeWidth="1.7" />
      <path d="M14.5 3.5V8H19M8.8 11.5h6.4M8.8 14.2h6.4M8.8 17h3.8" stroke={fill} strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
};

const MONOGRAM: Record<string, string> = {
  java: "J",
  php: "php",
  ruby: "Rb",
  kotlin: "Kt",
  swift: "Sw",
  csharp: "C#",
  cpp: "C+",
  c: "C",
  scala: "Sc",
  dart: "D",
  lua: "Lu",
  r: "R",
  powershell: "PS",
  less: "Le",
  sass: "Ss",
  css: "Css",
  config: "Cfg",
  prisma: "Pr",
  make: "Mk",
  html: "H",
  python: "Py",
  go: "Go",
  rust: "Rs",
  docker: "Dk",
  git: "Git",
};

export function FileIcon({
  name,
  size = 18,
  className,
  folder,
}: {
  name: string;
  size?: number;
  className?: string;
  folder?: boolean;
}) {
  if (folder) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h4.2c.5 0 .97.24 1.26.65l1.1 1.55H19.9a1.6 1.6 0 0 1 1.6 1.6v10.6a1.6 1.6 0 0 1-1.6 1.6H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z"
          fill="#FFB454"
        />
        <path d="M2.5 9.2h19v9.2a1.6 1.6 0 0 1-1.6 1.6H4.1a1.6 1.6 0 0 1-1.6-1.6V9.2Z" fill="#FF9E2C" />
      </svg>
    );
  }

  const meta = fileMeta(name);
  const key = meta.icon;
  const fill = COLORS[key] || COLORS.text;
  const glyph = GLYPHS[key];

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      {glyph ? (
        glyph(fill)
      ) : (
        <>
          <path d="M5.5 2.5h8.2L18.5 7.3v14.2h-13V2.5Z" fill={fill} opacity="0.14" />
          <path d="M5.5 2.5h8.2L18.5 7.3v14.2h-13V2.5Z" fill="none" stroke={fill} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13.7 2.5v4.8h4.8" fill="none" stroke={fill} strokeWidth="1.5" strokeLinejoin="round" />
          <text
            x="12"
            y="16.4"
            textAnchor="middle"
            fontFamily="'IBM Plex Mono', monospace"
            fontSize="7.2"
            fontWeight="600"
            fill={fill}
          >
            {(MONOGRAM[key] || meta.label).slice(0, 3)}
          </text>
        </>
      )}
    </svg>
  );
}

export function LangDot({ color, size = 10 }: { color: string; size?: number }) {
  return (
    <span
      className="inline-block rounded-full"
      style={{ width: size, height: size, backgroundColor: color }}
      aria-hidden="true"
    />
  );
}
