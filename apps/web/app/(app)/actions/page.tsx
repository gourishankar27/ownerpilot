import { Card, CardDescription, CardTitle } from "@ownerpilot/ui";

import { ActionCenterManager } from "@/components/action-center-manager";
import { draftAction, getActionCenter } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { requireUser } from "@/lib/session";

export default async function ActionsPage() {
  const send = serverApi(await requireUser());
  const actionCenter = await getActionCenter(send);
  const initialActionId = actionCenter.items[0]?.id;
  const initialDraft = initialActionId
    ? await draftAction(initialActionId, send).catch(() => null)
    : null;

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <CardTitle className="text-3xl">Action Center</CardTitle>
        <CardDescription className="max-w-3xl text-base leading-7">
          This is where insight becomes a human-approved next step: reorder
          plans, vendor follow-up drafts, bill warnings, and owner decisions
          with a clear open-watch-snooze-resolve workflow.
        </CardDescription>
      </Card>

      <ActionCenterManager
        initialDraft={initialDraft}
        initialSnapshot={actionCenter}
      />
    </div>
  );
}
