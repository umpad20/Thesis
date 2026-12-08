import { Suspense } from "react";
import { SettingsHub } from "@/components/settings-hub";
import { SettingsHubSkeleton } from "@/components/page-skeletons";

export const metadata = {
  title: "Settings · ReadSmart Faculty",
  description: "Configure educator AI voice narrator, profile, and system preferences.",
};

export default function TeacherSettingsPage() {
  return (
    <Suspense fallback={<SettingsHubSkeleton />}>
      <SettingsHub portal="teacher" />
    </Suspense>
  );
}
