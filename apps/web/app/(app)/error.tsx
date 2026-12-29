"use client";

import { Button, Card, CardDescription, CardTitle } from "@ownerpilot/ui";

export default function LoadError({ retry }: { retry: () => void }) {
  return (
    <Card className="space-y-4" role="alert">
      <CardTitle>We could not load your numbers</CardTitle>
      <CardDescription>
        Everything you saved is still there. Check your connection, then try
        again.
      </CardDescription>
      <Button onClick={() => retry()}>Try again</Button>
    </Card>
  );
}
