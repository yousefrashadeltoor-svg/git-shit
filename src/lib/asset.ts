/** Prefix a public asset path with the deployment base path (GitHub Pages). */
export const asset = (p: string): string =>
  `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/${p.replace(/^\//, "")}`;
