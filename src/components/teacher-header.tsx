"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  Download,
  X,
  Smile,
  Settings,
  LogOut,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  getCurrentUser,
  signOutUser,
  updateUserAvatar,
  fetchStudentsFromSupabase,
  fetchPasswordHelpRequests,
  UserProfile,
} from "@/utils/auth-helpers";
import {
  fetchAllLessons,
  fetchBadgesFromSupabase,
} from "@/utils/supabase-queries";
import type { Lesson, Badge, EnrolledStudent } from "@/lib/types";

const TEACHER_AVATARS = ["👩‍🏫", "👨‍🏫", "🦉", "📚", "🎓", "🌟", "🏆", "🚀", "🦊", "🐼", "🦁", "🐨"];

const DEFAULT_TEACHER: UserProfile = {
  id: "00000000-0000-0000-0000-000000000002",
  email: "teacher@gmail.com",
  fullName: "Teacher",
  role: "teacher",
  section: "Grade 3 Faculty",
  avatar: "👩‍🏫",
};

export function TeacherHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEFAULT_TEACHER);

  // Live Database Data for Global Typeahead Search
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);

  // Notification State
  const [isNotifsOpen, setIsNotifsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [passwordHelpRequests, setPasswordHelpRequests] = useState<
    Array<{
      studentId: string;
      studentName: string;
      email: string;
      section: string;
      requestedAt: string;
    }>
  >([]);
  const notifsContainerRef = useRef<HTMLDivElement>(null);

  // Profile Dropdown State
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileContainerRef = useRef<HTMLDivElement>(null);

  // Mascot Picker Modal
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  useEffect(() => {
    async function loadData() {
      const user = getCurrentUser() || DEFAULT_TEACHER;
      setCurrentUser(user);

      const [liveStudents, liveLessons, liveBadges, helpReqs] = await Promise.all([
        fetchStudentsFromSupabase(undefined, user.id),
        fetchAllLessons(),
        fetchBadgesFromSupabase(),
        fetchPasswordHelpRequests(user.id),
      ]);

      setStudents(liveStudents || []);
      setLessons(liveLessons || []);
      setBadges(liveBadges || []);
      setPasswordHelpRequests(helpReqs || []);
      if (helpReqs && helpReqs.length > 0) {
        setHasUnread(true);
      }
    }

    loadData();

    const refreshHelpRequests = () => {
      const user = getCurrentUser();
      if (user?.id) {
        fetchPasswordHelpRequests(user.id).then((reqs) => {
          setPasswordHelpRequests(reqs || []);
          if (reqs && reqs.length > 0) {
            setHasUnread(true);
          }
        });
      }
    };

    const handleStorageChange = () => {
      const user = getCurrentUser();
      if (user) {
        setCurrentUser(user);
        fetchStudentsFromSupabase(undefined, user.id).then((st) => setStudents(st || []));
        refreshHelpRequests();
      }
    };

    const pollInterval = setInterval(refreshHelpRequests, 15000);

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleStorageChange);
    window.addEventListener("passwordHelpUpdated", refreshHelpRequests);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleStorageChange);
      window.removeEventListener("passwordHelpUpdated", refreshHelpRequests);
    };
  }, []);

  // Keyboard shortcut & click outside listener for dropdowns
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsNotifsOpen(false);
        setIsProfileOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        notifsContainerRef.current &&
        !notifsContainerRef.current.contains(e.target as Node)
      ) {
        setIsNotifsOpen(false);
      }
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    window.location.replace("/api/auth/signout");
  };

  const handleSelectAvatar = async (emoji: string) => {
    const updated = await updateUserAvatar(emoji);
    if (updated) {
      setCurrentUser(updated);
    }
    setShowAvatarPicker(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // Live Notifications List
  const notificationsList = [
    {
      id: 1,
      title: "Classroom Active",
      message:
        students.length > 0
          ? `${students.length} student(s) enrolled and monitored in your live faculty dashboard.`
          : "Your classroom is ready. Enroll student accounts to track reading metrics.",
      time: "Live",
      type: "roster",
    },
    {
      id: 2,
      title: "Curriculum Repository",
      message: `${lessons.length} reading story passages available across ${badges.length} stage badges.`,
      time: "Synced",
      type: "curriculum",
    },
    {
      id: 3,
      title: "Protected Core Standards",
      message: "Stages 1–5 and Stories 1–15 are secured as developer default standards.",
      time: "System",
      type: "security",
    },
  ];

  return (
    <header className="h-16 min-h-[64px] bg-white border-b border-slate-200/80 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-50 shrink-0">
      {/* ── Left: Faculty Workspace Identity ── */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/60 uppercase tracking-wider">
            Teacher Workspace
          </span>
        </div>
      </div>

      {/* ── Right: Dark Mode, Notification Center & Faculty Profile ── */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <ThemeToggle variant="teacher" />

        {/* Notification Bell Dropdown */}
        <div ref={notifsContainerRef} className="relative">
            <button
            type="button"
            onClick={() => {
              setIsNotifsOpen(!isNotifsOpen);
              setHasUnread(false);
            }}
            aria-label="View Notifications"
            className={`h-9 w-9 relative rounded-xl border transition-colors cursor-pointer flex items-center justify-center shadow-2xs ${
              passwordHelpRequests.length > 0
                ? "text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-300"
                : "text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border-slate-200/80"
            }`}
          >
            <Bell className="w-4 h-4" />
            {passwordHelpRequests.length > 0 ? (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white animate-pulse">
                {passwordHelpRequests.length}
              </span>
            ) : hasUnread ? (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white animate-pulse" />
            ) : null}
          </button>

          {isNotifsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border-2 border-slate-100 overflow-hidden z-50 anim-pop-bounce">
              <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-blue-600" />
                  <span>Faculty Activity Center</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsNotifsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-2 divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {passwordHelpRequests.map((req) => (
                  <button
                    key={req.studentId}
                    type="button"
                    onClick={() => {
                      setIsNotifsOpen(false);
                      if (pathname === "/teacher/students") {
                        window.dispatchEvent(
                          new CustomEvent("openStudentPasswordReset", {
                            detail: { studentId: req.studentId },
                          })
                        );
                      } else {
                        router.push(
                          `/teacher/students?resetStudentId=${encodeURIComponent(req.studentId)}`
                        );
                      }
                    }}
                    className="w-full text-left p-2.5 mb-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 transition-colors space-y-1 cursor-pointer block"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                        <span>Password Help Needed</span>
                      </span>
                      <span className="text-[9px] font-black text-white bg-rose-600 px-1.5 py-0.5 rounded">
                        Action
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900 leading-snug">
                      <strong>{req.studentName}</strong> ({req.section}) forgot their password.
                    </p>
                    <span className="text-[10px] font-bold text-blue-600 block">
                      Click to reset password →
                    </span>
                  </button>
                ))}

                {notificationsList.map((n) => (
                  <div key={n.id} className="p-2.5 hover:bg-slate-50/80 rounded-xl transition-colors space-y-0.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                      <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                        {n.time}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{n.message}</p>
                  </div>
                ))}
              </div>

              <div className="p-2.5 border-t border-slate-100 bg-slate-50/60 text-center">
                <Link
                  href="/teacher/reports"
                  onClick={() => setIsNotifsOpen(false)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700"
                >
                  View Performance Analytics →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ── Functional Faculty Profile Dropdown ───────────────────────── */}
        <div ref={profileContainerRef} className="relative">
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="h-9 flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 transition-all text-left outline-none cursor-pointer select-none shadow-2xs"
          >
            <Avatar className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-800 flex-shrink-0">
              <AvatarFallback className="bg-slate-900 text-white font-bold text-[11px] rounded-lg flex items-center justify-center">
                {currentUser.avatar ? currentUser.avatar : getInitials(currentUser.fullName)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden md:block">
              <span className="text-xs font-bold text-slate-900 block leading-tight truncate max-w-[120px]">
                {currentUser.fullName}
              </span>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 ml-0.5 transition-transform duration-200 ${
                isProfileOpen ? "rotate-180 text-blue-600" : ""
              }`}
            />
          </button>

          {/* Profile Dropdown Popup Menu */}
          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden z-50 p-2 space-y-1 anim-pop-bounce">
              {/* Header Info */}
              <div className="p-3 bg-gradient-to-br from-blue-50/80 via-indigo-50/50 to-amber-50/30 rounded-xl border border-blue-100/80 flex items-center gap-3 mb-1">
                <span className="text-2xl p-1 bg-white rounded-xl shadow-2xs">
                  {currentUser.avatar || "👩‍🏫"}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-black text-slate-900 block truncate" title={currentUser.fullName}>
                    {currentUser.fullName}
                  </span>
                  <span className="inline-block text-[10px] font-bold text-blue-600 bg-blue-100/60 px-2 py-0.5 rounded-md mt-1">
                    {currentUser.section || "Grade 3 Faculty"} · Faculty
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                    {currentUser.email}
                  </span>
                </div>
              </div>

              {/* All Faculty Settings Hub */}
              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  router.push("/teacher/settings");
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-blue-600 transition-transform group-hover:rotate-45" />
                  <span>Faculty Settings</span>
                </div>
                <span className="text-[10px] font-semibold text-slate-400 group-hover:text-blue-600">
                  Preferences
                </span>
              </button>

              {/* Change Mascot / Avatar */}
              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  setShowAvatarPicker(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-pink-50 hover:text-pink-800 transition-colors cursor-pointer text-left group"
              >
                <Smile className="w-4 h-4 text-pink-500 transition-transform group-hover:scale-110" />
                <span>Change Faculty Mascot</span>
              </button>

              <div className="h-px bg-slate-100 my-1" />

              {/* Sign Out */}
              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  handleSignOut();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs text-rose-600 font-bold hover:bg-rose-50 rounded-xl transition-colors cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4 text-rose-600" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Mascot / Avatar Picker Modal ──────────────────────────────── */}
      {showAvatarPicker && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-100 anim-pop-bounce text-center">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">Choose Faculty Mascot</h3>
              <button
                type="button"
                onClick={() => setShowAvatarPicker(false)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 font-medium">
              Select an emoji avatar for your faculty profile:
            </p>

            <div className="grid grid-cols-4 gap-3 py-2">
              {TEACHER_AVATARS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleSelectAvatar(emoji)}
                  className={`text-2xl p-3 rounded-2xl border-2 transition-all hover:scale-110 cursor-pointer ${
                    currentUser.avatar === emoji
                      ? "border-blue-600 bg-blue-50/80 shadow-md shadow-blue-500/20"
                      : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
