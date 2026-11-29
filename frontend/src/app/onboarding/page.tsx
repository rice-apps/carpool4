import { ProfileForm } from "@/components/ProfileForm";
import { RequireAuth } from "@/components/RouteGate";

export default function OnboardingPage() {
  return (
    <RequireAuth>
      <ProfileForm onboarding />
    </RequireAuth>
  );
}
