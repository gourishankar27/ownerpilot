import { ProcurementWorkspace } from "@/components/procurement-workspace";
import { requireUser } from "@/lib/session";

export default async function ProcurementPage() {
  await requireUser();

  return <ProcurementWorkspace />;
}
