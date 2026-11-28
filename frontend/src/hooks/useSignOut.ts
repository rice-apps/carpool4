"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";

/**
 * Shared so that every screen which can strand someone — including the gates
 * themselves — can offer the way out.
 *
 * Lands on the board rather than /login: the board is public, so it always
 * works signed out, and a sign-out ending on a sign-in prompt reads as a
 * failure.
 */
export function useSignOut(): () => Promise<void> {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { signOut } = useAuth();

  return async function leave() {
    await signOut();
    queryClient.clear();
    router.replace("/");
  };
}
