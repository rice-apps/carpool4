import type { Metadata } from "next";

import { ProfileForm } from "@/components/profile/ProfileForm";

import { RequireAuth } from "@/components/RouteGate";

export const metadata: Metadata = { title: "Complete your profile" };

export default function OnboardingPage() {
  return (
    <RequireAuth>
      <ProfileForm onboarding />
    </RequireAuth>
  );
}
