"use client";

import { MessageScreen } from "@/components/MessageScreen";
import { Button } from "@/components/ui/button";

export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <MessageScreen
      alert
      title="This page didn’t load"
      action={
        <Button variant="outline" onClick={reset}>
          Try again
        </Button>
      }
    >
      The link is fine. This is a bug on our side.
    </MessageScreen>
  );
}
