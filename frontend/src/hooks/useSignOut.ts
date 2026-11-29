"use client";

import { useRouter } from "next/navigation";

import { useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/lib/auth";

/** Lands on "/" because it is public: ending on a sign-in prompt reads as a failure. */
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
