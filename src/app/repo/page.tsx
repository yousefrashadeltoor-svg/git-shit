import { Suspense } from "react";
import { RepoClient } from "./repo-client";

export default function RepoPage() {
  return (
    <Suspense fallback={<div className="py-24" />}>
      <RepoClient />
    </Suspense>
  );
}
