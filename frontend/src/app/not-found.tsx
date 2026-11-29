import { MessageScreen } from "@/components/MessageScreen";

/* Says nothing about rides: a stale ride link is answered on the ride route. */
export default function NotFound() {
  return (
    <MessageScreen title="Page not found">
      That link doesn’t go anywhere. The address may be wrong or out of date.
    </MessageScreen>
  );
}
