import { Suspense } from "react";
import { SettingsHub } from "@/components/settings-hub";
import { SettingsHubSkeleton } from "@/components/page-skeletons";

export const metadata = {
  title: "Settings · ReadSmart Student",
  description: "Configure AI voice narrator, profile, and preferences.",
};

export default function StudentSettingsPage() {
  return (
    <Suspense fallback={<SettingsHubSkeleton />}>
      <SettingsHub portal="student" />
    </Suspense>
  );
}
