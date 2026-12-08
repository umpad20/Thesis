import { Suspense } from "react";
import { BadgeCreationStudio } from "@/components/badge-creation-studio";
import { CurriculumStudioSkeleton } from "@/components/page-skeletons";

export const metadata = {
  title: "Stage Badge & Curriculum Studio · ReadSmart Faculty",
  description: "Author Grade 3 story lessons, interactive vocabulary terms, and comprehension quizzes.",
};

export default function CreateBadgePage() {
  return (
    <Suspense fallback={<CurriculumStudioSkeleton />}>
      <BadgeCreationStudio />
    </Suspense>
  );
}
