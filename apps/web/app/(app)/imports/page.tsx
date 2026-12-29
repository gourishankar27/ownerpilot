import { Card, CardDescription, CardTitle } from "@ownerpilot/ui";

import { ImportLedger } from "@/components/import-ledger";
import { ImportUploader } from "@/components/import-uploader";
import { getImportLedger } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { requireUser } from "@/lib/session";

export default async function ImportsPage() {
  const send = serverApi(await requireUser());
  const ledger = await getImportLedger(send);

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-brand-600)]">
          Historical memory
        </p>
        <CardTitle className="text-3xl">
          Start with exports your business already has
        </CardTitle>
        <CardDescription className="max-w-3xl text-base leading-7">
          OwnerPilot is designed for the real record trail owners already maintain:
          spreadsheet exports, purchase logs, utility bills, tax summaries, and recurring
          obligations that always come back.
        </CardDescription>
      </Card>

      <ImportUploader />
      <ImportLedger ledger={ledger} />
    </div>
  );
}
