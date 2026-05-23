import { requireRep } from "@/lib/auth";
import { PipelineClient } from "./pipeline-client";

export default async function PipelinePage() {
  const user = await requireRep();
  return <PipelineClient userId={user.id} />;
}
