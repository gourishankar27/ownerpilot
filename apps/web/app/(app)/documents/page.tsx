import { Card, CardDescription, CardTitle } from "@ownerpilot/ui";

import { DocumentsWorkspace } from "@/components/documents-workspace";
import { getDocuments } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { requireUser } from "@/lib/session";

export default async function DocumentsPage() {
  const send = serverApi(await requireUser());
  const documents = await getDocuments(send);

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <CardTitle className="text-3xl">Business documents with context</CardTitle>
        <CardDescription className="max-w-3xl text-base leading-7">
          Bills, invoices, supplier notes, and tax-ready documents give OwnerPilot
          richer context when it explains margin changes or cash pressure.
        </CardDescription>
      </Card>

      <DocumentsWorkspace initialDocuments={documents} />
    </div>
  );
}
