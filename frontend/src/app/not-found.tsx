import { MessageScreen } from "@/components/MessageScreen";

export default function NotFound() {
  return (
    <MessageScreen title="Page not found">
      That link doesn’t go anywhere. The address may be wrong or out of date.
    </MessageScreen>
  );
}
