import { Suspense } from "react";
import { EditorStudio } from "@/components/EditorStudio";

export default function EditorPage() {
  return (
    <div className="py-8">
      <div className="stencil-rule">
        <span className="label text-hazard">Studio</span>
      </div>
      <h1 className="display mt-3 text-[clamp(2rem,4.6vw,3rem)]">
        The editor <span className="text-hazard">/ VS Code feel</span>
      </h1>
      <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-muted">
        Drop a folder, edit anything, preview binaries, then commit to a repository — or keep it as a local project and
        push it later. Renaming, moving, creating and deleting files all work here.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-[560px]" />}>
          <EditorStudio />
        </Suspense>
      </div>
    </div>
  );
}
