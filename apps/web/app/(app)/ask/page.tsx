import { Card, CardDescription, CardTitle } from "@ownerpilot/ui";

import { InvestigationConsole } from "@/components/investigation-console";
import { ModelProviderSettings } from "@/components/model-provider-settings";
import { getModelProviderProfile } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { requireUser } from "@/lib/session";

export default async function AskPage() {
  const send = serverApi(await requireUser());
  const profile = await getModelProviderProfile(send);

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <CardTitle className="text-3xl">Ask OwnerPilot</CardTitle>
        <CardDescription className="max-w-3xl text-base leading-7">
          This is the flagship AI surface: structured business data, recurring
          obligations, and supporting documents combined into a focused answer
          with evidence and recommendations.
        </CardDescription>
      </Card>

      <InvestigationConsole />
      <ModelProviderSettings initialProfile={profile} />
    </div>
  );
}
