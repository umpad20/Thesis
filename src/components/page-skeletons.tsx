import { Skeleton } from "@/components/ui/skeleton";

/**
 * ── Student Home Dashboard Skeleton ─────────────────────────────────────────
 */
export function DashboardHomeSkeleton() {
  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Welcome Banner Skeleton */}
      <div className="rounded-3xl p-6 sm:p-8 bg-slate-100/80 border border-slate-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-lg w-full">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-8 w-64 rounded-xl" />
          <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="w-24 h-12 rounded-2xl" />
          <Skeleton className="w-32 h-12 rounded-2xl" />
        </div>
      </div>

      {/* 4 KPI Metrics Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20 rounded-md" />
              <Skeleton className="w-9 h-9 rounded-xl" />
            </div>
            <Skeleton className="h-7 w-24 rounded-lg" />
            <Skeleton className="h-3 w-16 rounded-md" />
          </div>
        ))}
      </div>

      {/* Living Storybook Pathway & Recent Quizzes Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 p-6 rounded-3xl bg-white border border-slate-200/80 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-6 w-48 rounded-lg" />
              <Skeleton className="h-4 w-64 max-w-full rounded-md" />
            </div>
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-3">
                <Skeleton className="h-32 w-full rounded-xl" />
                <Skeleton className="h-5 w-32 rounded-md" />
                <Skeleton className="h-3 w-20 rounded-md" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-3xl bg-white border border-slate-200/80 space-y-4">
          <Skeleton className="h-6 w-36 rounded-lg" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-3.5 rounded-2xl border border-slate-100 flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-28 rounded-md" />
                  <Skeleton className="h-3 w-16 rounded-md" />
                </div>
                <Skeleton className="h-6 w-12 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ── Leaderboard Skeleton ────────────────────────────────────────────────────
 */
export function LeaderboardSkeleton() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in duration-200">
      {/* Header & Toggle */}
      <div className="text-center space-y-3">
        <Skeleton className="h-5 w-40 rounded-full mx-auto" />
        <Skeleton className="h-8 w-72 max-w-full rounded-xl mx-auto" />
        <Skeleton className="h-4 w-96 max-w-full rounded-md mx-auto" />
        <div className="flex justify-center pt-2">
          <Skeleton className="h-11 w-80 max-w-full rounded-2xl" />
        </div>
      </div>

      {/* Podium 3 Champions */}
      <div className="grid grid-cols-3 gap-4 items-end max-w-2xl mx-auto pt-6">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-3 text-center h-48 flex flex-col justify-end">
          <Skeleton className="w-12 h-12 rounded-full mx-auto" />
          <Skeleton className="h-4 w-20 rounded-md mx-auto" />
          <Skeleton className="h-6 w-16 rounded-full mx-auto" />
        </div>
        <div className="p-5 rounded-2xl bg-amber-50/60 border-2 border-amber-200 space-y-3 text-center h-60 flex flex-col justify-end">
          <Skeleton className="w-16 h-16 rounded-full mx-auto bg-amber-200/80" />
          <Skeleton className="h-5 w-24 rounded-md mx-auto" />
          <Skeleton className="h-7 w-20 rounded-full mx-auto" />
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-3 text-center h-44 flex flex-col justify-end">
          <Skeleton className="w-12 h-12 rounded-full mx-auto" />
          <Skeleton className="h-4 w-20 rounded-md mx-auto" />
          <Skeleton className="h-6 w-16 rounded-full mx-auto" />
        </div>
      </div>

      {/* Roster List */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 space-y-3">
        <Skeleton className="h-5 w-48 rounded-md mb-4" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="p-3.5 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="w-8 h-8 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-20 rounded-md" />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ── Storybook Map / Badges Skeleton ─────────────────────────────────────────
 */
export function StorybookMapSkeleton() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 rounded-xl" />
          <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        </div>
        <Skeleton className="h-10 w-36 rounded-2xl" />
      </div>

      {/* 5 Stage Pathway Cards */}
      <div className="space-y-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <Skeleton className="w-16 h-16 rounded-2xl flex-shrink-0" />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-32 rounded-md" />
                  <Skeleton className="h-4 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3.5 w-64 max-w-full rounded-md" />
                <Skeleton className="h-2 w-40 rounded-full" />
              </div>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <Skeleton className="h-10 w-28 rounded-xl flex-1 md:flex-none" />
              <Skeleton className="h-10 w-32 rounded-xl flex-1 md:flex-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ── Achievements & Rewards Showcase Skeleton ────────────────────────────────
 */
export function AchievementsSkeleton() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-40 rounded-xl" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="h-9 w-44 rounded-xl" />
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="w-8 h-8 rounded-xl" />
            </div>
            <Skeleton className="h-7 w-20 rounded-lg" />
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>

      {/* Earned Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-4">
            <div className="flex items-center gap-3.5">
              <Skeleton className="w-14 h-14 rounded-2xl flex-shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-20 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-3 w-full rounded-md" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ── Vocabulary Vault Skeleton ───────────────────────────────────────────────
 */
export function VocabularyVaultSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {[1, 2].map((section) => (
        <div
          key={section}
          className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44 rounded-md" />
                <Skeleton className="h-3 w-28 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((card) => (
              <div
                key={card}
                className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-28 rounded-md" />
                  <Skeleton className="w-8 h-8 rounded-full" />
                </div>
                <Skeleton className="h-3.5 w-full rounded-md" />
                <Skeleton className="h-3.5 w-5/6 rounded-md" />
                <Skeleton className="h-8 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * ── Quiz Evaluation Skeleton ────────────────────────────────────────────────
 */
export function QuizEvaluationSkeleton() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 py-2 animate-in fade-in duration-200">
      {/* Top Progress Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-6 w-56 rounded-lg" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
        <Skeleton className="h-2.5 w-full rounded-full" />
      </div>

      {/* Main Question Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 space-y-6">
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-24 rounded-full" />
          <Skeleton className="h-7 w-11/12 rounded-lg" />
          <Skeleton className="h-7 w-2/3 rounded-lg" />
        </div>

        {/* 4 Choice Cards */}
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex items-center gap-3.5"
            >
              <Skeleton className="w-8 h-8 rounded-xl flex-shrink-0" />
              <Skeleton className="h-4 w-3/4 rounded-md" />
            </div>
          ))}
        </div>

        {/* Submit Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-11 w-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * ── Settings Hub Skeleton (Student & Teacher) ───────────────────────────────
 */
export function SettingsHubSkeleton() {
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-200">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48 rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-md" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 p-4 rounded-2xl bg-white border border-slate-200/80 space-y-2.5 h-fit">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-11 w-full rounded-xl" />
          ))}
        </div>
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-6">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-4">
            <Skeleton className="w-16 h-16 rounded-2xl flex-shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-3.5 w-52 rounded-md" />
              <Skeleton className="h-3 w-32 rounded-md" />
            </div>
          </div>
          <div className="space-y-3">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-10 w-36 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ── Teacher Dashboard & Reports Skeleton ────────────────────────────────────
 */
export function TeacherDashboardSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Skeleton className="h-7 w-56 rounded-xl" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
      </div>

      {/* 4 Stat Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-4 rounded-xl bg-white border border-slate-200/80 space-y-2.5">
            <Skeleton className="h-3 w-24 rounded-md" />
            <div className="flex items-baseline justify-between">
              <Skeleton className="h-7 w-20 rounded-lg" />
              <Skeleton className="h-5 w-16 rounded-md" />
            </div>
            <Skeleton className="h-3 w-28 rounded-md" />
          </div>
        ))}
      </div>

      {/* Section Filter Chips Bar */}
      <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 flex items-center gap-2 flex-wrap">
        <Skeleton className="h-4 w-24 rounded-md mr-2" />
        <Skeleton className="h-8 w-28 rounded-xl" />
        <Skeleton className="h-8 w-24 rounded-xl" />
        <Skeleton className="h-8 w-24 rounded-xl" />
      </div>

      {/* Main Content Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map((panel) => (
          <div key={panel} className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <Skeleton className="h-4 w-44 rounded-md" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-9 h-9 rounded-xl flex-shrink-0" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-32 rounded-md" />
                      <Skeleton className="h-3 w-20 rounded-md" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ── Curriculum & Badge Creation Studio Skeleton ─────────────────────────────
 */
export function CurriculumStudioSkeleton() {
  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Skeleton className="w-10 h-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-64 rounded-lg" />
            <Skeleton className="h-3.5 w-80 max-w-full rounded-md" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3.5 w-28 rounded-md" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36 rounded-md" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * ── Enroll Roster Form Skeleton ─────────────────────────────────────────────
 */
export function EnrollRosterSkeleton() {
  return (
    <div className="space-y-4 max-w-7xl mx-auto animate-in fade-in duration-200">
      <Skeleton className="h-5 w-44 rounded-md" />
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <Skeleton className="h-5 w-36 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center gap-3">
            <Skeleton className="w-7 h-7 rounded-lg flex-shrink-0" />
            <Skeleton className="h-10 flex-[3] rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
            <Skeleton className="h-10 flex-[3] rounded-lg" />
            <Skeleton className="h-10 w-44 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ── Login Card Skeleton ─────────────────────────────────────────────────────
 */
export function LoginFormSkeleton() {
  return (
    <div className="bg-white py-8 px-6 rounded-2xl border border-slate-200 sm:px-10 space-y-5 animate-in fade-in duration-200">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-28 rounded-md" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-24 rounded-md" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32 rounded-md" />
        <Skeleton className="h-4 w-24 rounded-md" />
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  );
}

/**
 * ── Compact Inline List Skeleton (for modals, activity feeds, & tables) ─────
 */
export function CompactListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 p-3 animate-in fade-in duration-200">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3"
        >
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-44 max-w-full rounded-md" />
            <Skeleton className="h-3 w-28 rounded-md" />
          </div>
          <Skeleton className="h-5 w-14 rounded-full flex-shrink-0" />
        </div>
      ))}
    </div>
  );
}

/**
 * ── Table / Roster Skeleton ─────────────────────────────────────────────────
 */
export function TableRosterSkeleton() {
  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="space-y-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="p-4 rounded-2xl border border-slate-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36 rounded-md" />
                <Skeleton className="h-3 w-24 rounded-md" />
              </div>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-4 w-16 rounded-md" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * ── Picture Book Reader Skeleton ────────────────────────────────────────────
 */
export function LessonReaderSkeleton() {
  return (
    <div className="h-full min-h-0 flex flex-col justify-between w-full max-w-full mx-auto gap-2 sm:gap-3 py-0.5 sm:py-1 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-between shrink-0">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40 rounded-md" />
          <Skeleton className="h-6 w-56 rounded-lg" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-xl" />
        </div>
      </div>

      {/* 2-Page Book Spread */}
      <div className="flex-1 min-h-0 bg-slate-900 p-3 sm:p-4 rounded-3xl border-4 border-amber-200/30 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-2 rounded-2xl overflow-hidden bg-white flex-1 min-h-0">
          {/* Left Page (Art) */}
          <div className="p-6 sm:p-8 flex flex-col justify-between border-r border-amber-200/60 bg-amber-50/20">
            <div className="space-y-4">
              <div className="flex justify-between">
                <Skeleton className="h-6 w-32 rounded-xl" />
                <Skeleton className="h-4 w-16 rounded-md" />
              </div>
              <Skeleton className="h-64 sm:h-72 w-full rounded-2xl" />
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-amber-200/40">
              <Skeleton className="h-9 w-28 rounded-xl" />
              <Skeleton className="h-4 w-16 rounded-md" />
            </div>
          </div>

          {/* Right Page (Text) */}
          <div className="p-6 sm:p-8 flex flex-col justify-between bg-white">
            <div className="space-y-6">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="h-4 w-20 rounded-md" />
              </div>
              <div className="p-6 rounded-3xl bg-amber-50/40 border border-amber-200/60 space-y-4">
                <Skeleton className="h-3 w-48 rounded-md" />
                <Skeleton className="h-8 w-full rounded-lg" />
                <Skeleton className="h-8 w-3/4 rounded-lg" />
              </div>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-amber-200/40">
              <Skeleton className="h-11 w-32 rounded-xl" />
              <Skeleton className="h-11 w-32 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
