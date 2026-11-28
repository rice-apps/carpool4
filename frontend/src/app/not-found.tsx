import { MessageScreen } from "@/components/MessageScreen";

/*
 * Deliberately says nothing about cancelled rides: a stale ride link resolves
 * on the ride route and is answered there with "Ride not found".
 */
export default function NotFound() {
  return (
    <MessageScreen title="Page not found">
      That link doesn’t go anywhere. The address may be wrong or out of date.
    </MessageScreen>
  );
}
