# Git Shit

**GitHub, minus the friction.** A fast, friendly, frontend-only GitHub client — no server, no
database, no account of its own. Your token stays in your browser and every request goes straight
to the official GitHub REST API.

## What it does

- **Drop a whole folder** and it is uploaded exactly as it is on your disk — nested folders,
  dotfiles, everything. Drag & drop or pick a directory.
- **A real editor** — VS Code feel: activity rail, tab strip with dirty markers, breadcrumbs,
  syntax highlighting, `Ln/Col` status bar, font size / tab size / word wrap settings.
- **Preview everything** — SVG (rendered over a transparency checker), images, video, audio, PDF,
  Markdown (GFM), documents and code. No downloading just to look at a file.
- **Full file operations** — create file/folder, rename (including the extension), move to another
  folder, delete, download, edit and commit.
- **Unzip / export ZIP** — import an archive and its folder structure is rebuilt in the project,
  or export the whole project as a `.zip`.
- **Large files** — anything big is pushed through the Git Blobs → Trees → Commits API in one
  atomic commit.
- **Four ways to connect** — Personal Access Token, OAuth web flow, GitHub Device Flow, and a
  one-tap "Sign in with GitHub" button. All four report their handshake status live.
- **Everything else GitHub has** — repositories, create-repo wizard with live name availability and
  a customize step, issues, pull requests, commits, branches, notifications with mark-as-read,
  search (repos / people / code), profile editing, starring, forking, archiving and deleting.
- **Arabic + English** with true RTL, and a light / dark theme.

## Connect your account

| Method | Where |
| --- | --- |
| Personal Access Token | `/connect` → *Personal access token* |
| OAuth web flow | `/connect` → *OAuth web flow* (needs your OAuth app client ID) |
| Device flow | `/connect` → *Device flow* |
| One-tap provider sign-in | `/connect` → *Sign in with GitHub* |

Browser CORS blocks `github.com/login/oauth/access_token`, so for the OAuth and device flows you can
point the app at a tiny token-exchange proxy (a Cloudflare Worker or Vercel function) in
**Settings → Advanced**. The token is then exchanged server-side on *your* proxy and returned to the
browser — the app itself still has no backend.

```js
// minimal proxy (Cloudflare Worker / Vercel Function)
export default {
  async fetch(req) {
    const body = await req.text();
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
    });
    return new Response(res.body, {
      headers: {
        "content-type": "application/json",
        "access-control-allow-origin": "*",
      },
    });
  },
};
```

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

## Deploy to GitHub Pages

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds a static export and publishes it
to GitHub Pages automatically.

---

Git Shit · frontend only · no server, no database
