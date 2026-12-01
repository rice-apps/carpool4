"use client";

import { useQuery } from "@tanstack/react-query";

export function useEmailNotifications() {
  const { data, isError } = useQuery({
    queryKey: ["email-notifications"],
    queryFn: async ({ signal }) => {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
      const settingsUrl = `${baseUrl.replace(/\/$/, "")}/notification-settings`;
      const response = await fetch(settingsUrl, {
        signal,
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Couldn’t check email notifications.");
      const settings: unknown = await response.json();
      return (
        typeof settings === "object" &&
        settings !== null &&
        "emailNotificationsEnabled" in settings &&
        settings.emailNotificationsEnabled === true
      );
    },
    retry: false,
  });

  return data === true && !isError;
}
