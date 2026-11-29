import { ProfileForm } from "@/components/profile/ProfileForm";
import { RequireAuth } from "@/components/RouteGate";

export default function OnboardingPage() {
  return (
    <RequireAuth>
      <ProfileForm onboarding />
    </RequireAuth>
  );
}
