"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Download,
  UserPlus,
  Layers,
  Plus,
  Trophy,
  Users,
  FileText,
  Send,
  CheckCircle2,
  Pencil,
  Archive,
  RotateCcw,
  Trash2,
  ArrowUpAZ,
  ArrowDownZA,
  ArrowUpDown,
  AlertTriangle,
  X,
  Loader2,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CertificateModal } from "@/components/certificate-modal";
import { StudentRecordModal } from "@/components/student-record-modal";
import { StudentAvatar } from "@/components/student-avatar";
import {
  addTeacherSection,
  renameTeacherSection,
  fetchTeacherSectionsFromSupabase,
  fetchStudentsFromSupabase,
  updateStudentArchiveStatus,
  deleteStudentAccount,
  resetStudentPassword,
  fetchPasswordHelpRequests,
  getCurrentUser,
} from "@/utils/auth-helpers";
import {
  compareNamesAlphabetical,
  stripDiacritics,
} from "@/utils/excel-roster-parser";
import {
  fetchTeacherInterventionRadar,
  sendTeacherGuidanceNote,
  type TeacherReportRow,
} from "@/utils/supabase-queries";
import { TableRosterSkeleton } from "@/components/page-skeletons";
import type { EnrolledStudent, InterventionPupil } from "@/lib/types";

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [sections, setSections] = useState<string[]>(["Grade 3-A"]);
  const [selectedSection, setSelectedSection] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState<"name-asc" | "name-desc" | "comp-desc" | "comp-asc" | "default">("name-asc");
  const [loading, setLoading] = useState(true);
  const [selectedCertificateStudent, setSelectedCertificateStudent] = useState<EnrolledStudent | null>(null);

  // Add / Edit Section Modal States
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [newSectionInput, setNewSectionInput] = useState("");
  const [sectionModalError, setSectionModalError] = useState("");
  const [isSavingSection, setIsSavingSection] = useState(false);

  const [editingSectionName, setEditingSectionName] = useState<string | null>(null);
  const [editSectionInput, setEditSectionInput] = useState("");
  const [editSectionError, setEditSectionError] = useState("");

  // Archive & Permanent Delete States
  const [studentPendingArchive, setStudentPendingArchive] = useState<EnrolledStudent | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [archiveSearchTerm, setArchiveSearchTerm] = useState("");
  const [studentPendingDelete, setStudentPendingDelete] = useState<EnrolledStudent | null>(null);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Teacher-Assisted Password Reset States
  const [passwordHelpIds, setPasswordHelpIds] = useState<Set<string>>(new Set());
  const [studentForPasswordReset, setStudentForPasswordReset] = useState<EnrolledStudent | null>(null);
  const [customResetPassword, setCustomResetPassword] = useState("Student2026!");
  const [showResetPassword, setShowResetPassword] = useState(true);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPasswordError, setResetPasswordError] = useState("");
  const [resetSuccessResult, setResetSuccessResult] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedResetCreds, setCopiedResetCreds] = useState(false);

  // Individual Student Record & Guidance Note States
  const [radarPupils, setRadarPupils] = useState<InterventionPupil[]>([]);
  const [selectedPupilForRecord, setSelectedPupilForRecord] = useState<InterventionPupil | null>(null);
  const [selectedReportForRecord, setSelectedReportForRecord] = useState<TeacherReportRow | null>(null);
  const [selectedPupilForNote, setSelectedPupilForNote] = useState<InterventionPupil | null>(null);
  const [noteMessage, setNoteMessage] = useState("");
  const [isSendingNote, setIsSendingNote] = useState(false);
  const [noteSentSuccess, setNoteSentSuccess] = useState(false);

  // Load dynamically enrolled students and sections from Supabase on mount
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const user = getCurrentUser();
      const teacherId = user?.id;

      try {
        const liveSections = await fetchTeacherSectionsFromSupabase(teacherId);
        if (Array.isArray(liveSections) && liveSections.length > 0) {
          setSections(liveSections);
        }
      } catch {
        setSections(["Grade 3-A"]);
      }

      try {
        // Fetch all students (active + archived), radar data, and password help requests
        const [liveStudents, radarData, helpRequests] = await Promise.all([
          fetchStudentsFromSupabase(undefined, teacherId, { includeArchived: true }),
          fetchTeacherInterventionRadar(teacherId || "", undefined),
          fetchPasswordHelpRequests(teacherId),
        ]);
        setStudents(liveStudents || []);
        if (radarData?.pupils) {
          setRadarPupils(radarData.pupils);
        }
        if (Array.isArray(helpRequests) && helpRequests.length > 0) {
          setPasswordHelpIds(new Set(helpRequests.map((r) => r.studentId)));
        }

        // Auto-open Reset Password modal if navigated from Teacher Notification Bell
        if (typeof window !== "undefined") {
          const urlParams = new URLSearchParams(window.location.search);
          const resetId = urlParams.get("resetStudentId");
          if (resetId && Array.isArray(liveStudents)) {
            const target = liveStudents.find(
              (st) => st.supabaseUserId === resetId || st.id === resetId
            );
            if (target) {
              setStudentForPasswordReset(target);
              setCustomResetPassword("Student2026!");
              setShowResetPassword(true);
              setResetPasswordError("");
              setResetSuccessResult(null);
            }
          }
        }
      } catch {
        setStudents([]);
      }
      setLoading(false);
    }
    loadData();
  }, []);

  // Listen for direct Bell notification click when already on /teacher/students
  useEffect(() => {
    const handleOpenReset = (e: Event) => {
      const detail = (e as CustomEvent<{ studentId?: string }>).detail;
      if (!detail?.studentId) return;
      const target = students.find(
        (st) => st.supabaseUserId === detail.studentId || st.id === detail.studentId
      );
      if (target) {
        openPasswordResetModal(target);
      }
    };
    window.addEventListener("openStudentPasswordReset", handleOpenReset);
    return () => window.removeEventListener("openStudentPasswordReset", handleOpenReset);
  }, [students]);

  const [liveOnlineIds, setLiveOnlineIds] = useState<Set<string>>(new Set());
  const [recentBroadcasts, setRecentBroadcasts] = useState<Record<string, number>>({});

  // Real-time student presence tracking via Supabase Channel and BroadcastChannel
  useEffect(() => {
    let presenceChannel: any = null;
    let bc: BroadcastChannel | null = null;

    try {
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        bc = new BroadcastChannel("readsmart_student_presence");
        bc.onmessage = (event) => {
          const data = event.data;
          if (!data || !data.studentId) return;
          if (data.online === false || data.type === "offline") {
            setLiveOnlineIds((prev) => {
              const next = new Set(prev);
              next.delete(data.studentId);
              return next;
            });
            setRecentBroadcasts((prev) => {
              const next = { ...prev };
              delete next[data.studentId];
              return next;
            });
          } else {
            setLiveOnlineIds((prev) => new Set(prev).add(data.studentId));
            setRecentBroadcasts((prev) => ({ ...prev, [data.studentId]: Date.now() }));
          }
        };
      }
    } catch {
      // ignore
    }

    // Connect to Supabase Realtime Presence Channel
    import("@/utils/supabase/client")
      .then(({ createClient }) => {
        const supabase = createClient();
        presenceChannel = supabase.channel("readsmart_online_presence");
        presenceChannel
          .on("presence", { event: "sync" }, () => {
            const state = presenceChannel.presenceState();
            const onlineSet = new Set<string>();
            Object.values(state).forEach((presences: any) => {
              if (Array.isArray(presences)) {
                presences.forEach((p: any) => {
                  if (p?.studentId) onlineSet.add(p.studentId);
                });
              }
            });
            setLiveOnlineIds((prev) => {
              const combined = new Set(onlineSet);
              Object.keys(recentBroadcasts).forEach((id) => combined.add(id));
              return combined;
            });
          })
          .on("presence", { event: "join" }, ({ newPresences }: any) => {
            if (Array.isArray(newPresences)) {
              setLiveOnlineIds((prev) => {
                const next = new Set(prev);
                newPresences.forEach((p: any) => {
                  if (p?.studentId) next.add(p.studentId);
                });
                return next;
              });
            }
          })
          .on("presence", { event: "leave" }, ({ leftPresences }: any) => {
            if (Array.isArray(leftPresences)) {
              setLiveOnlineIds((prev) => {
                const next = new Set(prev);
                leftPresences.forEach((p: any) => {
                  if (p?.studentId) next.delete(p.studentId);
                });
                return next;
              });
            }
          })
          .subscribe();
      })
      .catch(() => {});

    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      setRecentBroadcasts((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        Object.entries(prev).forEach(([id, ts]) => {
          if (now - ts < 45000) {
            next[id] = ts;
          } else {
            changed = true;
          }
        });
        if (changed) {
          setLiveOnlineIds((prevOnline) => {
            const updated = new Set(prevOnline);
            Object.keys(prev).forEach((id) => {
              if (!next[id] && !presenceChannel?.presenceState()?.[id]) {
                updated.delete(id);
              }
            });
            return updated;
          });
        }
        return next;
      });
    }, 15000);

    return () => {
      clearInterval(cleanupInterval);
      if (bc) bc.close();
      if (presenceChannel) {
        try {
          import("@/utils/supabase/client").then(({ createClient }) => {
            createClient().removeChannel(presenceChannel);
          });
        } catch {}
      }
    };
  }, []);

  const safeSections = Array.isArray(sections) && sections.length > 0 ? sections : ["Grade 3-A"];

  const activeStudents = students.filter((s) => !s.isArchived);
  const archivedStudents = students
    .filter((s) => Boolean(s.isArchived))
    .sort((a, b) => compareNamesAlphabetical(a.name, b.name));

  const filteredArchivedStudents = archivedStudents.filter((s) => {
    if (!archiveSearchTerm.trim()) return true;
    const q = stripDiacritics(archiveSearchTerm).toLowerCase();
    return (
      stripDiacritics(s.name).toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      (s.email && s.email.toLowerCase().includes(q)) ||
      (s.section && stripDiacritics(s.section).toLowerCase().includes(q))
    );
  });

  const sectionStudents = activeStudents.filter(
    (s) =>
      selectedSection === "all" ||
      s.section?.trim().toLowerCase() === selectedSection.trim().toLowerCase()
  );

  const getStudentCategory = (s: EnrolledStudent): "mastering" | "on track" | "needs review" => {
    const compVal = parseFloat(s.comprehension.replace("%", "")) || s.accuracyRaw || 0;
    const statusLower = s.status.toLowerCase();
    if (
      statusLower.includes("review") ||
      statusLower.includes("critical") ||
      statusLower.includes("practice") ||
      compVal < 70
    ) {
      return "needs review";
    }
    if (statusLower.includes("track") || (compVal >= 70 && compVal < 85)) {
      return "on track";
    }
    return "mastering";
  };

  const masteringCount = sectionStudents.filter((s) => getStudentCategory(s) === "mastering").length;
  const onTrackCount = sectionStudents.filter((s) => getStudentCategory(s) === "on track").length;
  const needsReviewCount = sectionStudents.filter((s) => getStudentCategory(s) === "needs review").length;

  // Filter active students based on section tab, status, and accent-insensitive search term, then sort
  const filteredStudents = activeStudents
    .filter((s) => {
      const matchesSection =
        selectedSection === "all" ||
        s.section?.trim().toLowerCase() === selectedSection.trim().toLowerCase();

      const q = stripDiacritics(searchTerm).toLowerCase();
      const matchesSearch =
        !q ||
        stripDiacritics(s.name).toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q));

      const category = getStudentCategory(s);
      const matchesFilter =
        filterStatus === "all" ||
        filterStatus === category ||
        s.status.toLowerCase().includes(filterStatus);

      return matchesSection && matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      if (sortBy === "name-asc") return compareNamesAlphabetical(a.name, b.name);
      if (sortBy === "name-desc") return compareNamesAlphabetical(b.name, a.name);
      if (sortBy === "comp-desc") {
        const compA = parseFloat(a.comprehension.replace("%", "")) || a.accuracyRaw || 0;
        const compB = parseFloat(b.comprehension.replace("%", "")) || b.accuracyRaw || 0;
        return compB - compA || compareNamesAlphabetical(a.name, b.name);
      }
      if (sortBy === "comp-asc") {
        const compA = parseFloat(a.comprehension.replace("%", "")) || a.accuracyRaw || 0;
        const compB = parseFloat(b.comprehension.replace("%", "")) || b.accuracyRaw || 0;
        return compA - compB || compareNamesAlphabetical(a.name, b.name);
      }
      return 0;
    });

  const showToast = (type: "success" | "error", text: string) => {
    setActionBanner({ type, text });
    setTimeout(() => {
      setActionBanner((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleAddSectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSectionInput.trim();
    if (!clean) {
      setSectionModalError("Please enter a section name.");
      return;
    }
    if (safeSections.some((s) => s.trim().toLowerCase() === clean.toLowerCase())) {
      setSectionModalError(`Section "${clean}" already exists.`);
      return;
    }
    setIsSavingSection(true);
    setSectionModalError("");
    const teacher = getCurrentUser();
    const updated = await addTeacherSection(clean, teacher?.id);
    setSections(updated);
    setSelectedSection(clean);
    setIsSavingSection(false);
    setIsAddSectionOpen(false);
    setNewSectionInput("");
    showToast("success", `Section "${clean}" added.`);
  };

  const handleEditSectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSectionName) return;
    const cleanNew = editSectionInput.trim();
    if (!cleanNew) {
      setEditSectionError("Section name cannot be empty.");
      return;
    }
    if (cleanNew.toLowerCase() === editingSectionName.trim().toLowerCase() && cleanNew === editingSectionName) {
      setEditingSectionName(null);
      return;
    }
    setIsSavingSection(true);
    setEditSectionError("");
    const teacher = getCurrentUser();
    const res = await renameTeacherSection(editingSectionName, cleanNew, teacher?.id);
    setIsSavingSection(false);

    if (!res.success) {
      setEditSectionError(res.error || "Could not rename section.");
      return;
    }

    const oldLower = editingSectionName.trim().toLowerCase();
    setSections(res.sections);
    setStudents((prev) =>
      prev.map((st) =>
        st.section?.trim().toLowerCase() === oldLower ? { ...st, section: cleanNew } : st
      )
    );
    if (selectedSection.trim().toLowerCase() === oldLower) {
      setSelectedSection(cleanNew);
    }
    setEditingSectionName(null);
    setEditSectionInput("");
    showToast("success", `Section renamed to "${cleanNew}".`);
  };

  const handleConfirmArchive = async () => {
    if (!studentPendingArchive) return;
    const targetId = studentPendingArchive.supabaseUserId || studentPendingArchive.id;
    setBusyStudentId(targetId);
    const res = await updateStudentArchiveStatus(targetId, "archive");
    setBusyStudentId(null);

    if (!res.success) {
      showToast("error", res.error || "Failed to archive student.");
      return;
    }

    const archivedName = studentPendingArchive.name;
    setStudents((prev) =>
      prev.map((s) =>
        (s.supabaseUserId || s.id) === targetId ? { ...s, isArchived: true } : s
      )
    );
    setStudentPendingArchive(null);
    showToast("success", `${archivedName} was moved to Archived Students.`);
  };

  const handleRestoreStudent = async (s: EnrolledStudent) => {
    const targetId = s.supabaseUserId || s.id;
    setBusyStudentId(targetId);
    const res = await updateStudentArchiveStatus(targetId, "restore");
    setBusyStudentId(null);

    if (!res.success) {
      showToast("error", res.error || "Failed to restore student.");
      return;
    }

    setStudents((prev) =>
      prev.map((st) =>
        (st.supabaseUserId || st.id) === targetId ? { ...st, isArchived: false } : st
      )
    );
    if (studentPendingDelete && (studentPendingDelete.supabaseUserId || studentPendingDelete.id) === targetId) {
      setStudentPendingDelete(null);
    }
    showToast("success", `${s.name} has been restored to ${s.section}.`);
  };

  const handleConfirmPermanentDelete = async () => {
    if (!studentPendingDelete) return;
    const targetId = studentPendingDelete.supabaseUserId || studentPendingDelete.id;
    setBusyStudentId(targetId);
    const res = await deleteStudentAccount(targetId);
    setBusyStudentId(null);

    if (!res.success) {
      showToast("error", res.error || "Failed to delete student permanently.");
      return;
    }

    const deletedName = studentPendingDelete.name;
    setStudents((prev) => prev.filter((st) => (st.supabaseUserId || st.id) !== targetId));
    setStudentPendingDelete(null);
    showToast("success", `${deletedName} was permanently deleted.`);
  };

  const openPasswordResetModal = (s: EnrolledStudent) => {
    setStudentForPasswordReset(s);
    setCustomResetPassword("Student2026!");
    setShowResetPassword(true);
    setResetPasswordError("");
    setResetSuccessResult(null);
    setCopiedResetCreds(false);
  };

  const generateFriendlyPassword = () => {
    const words = ["ReadStar", "StoryKid", "BookHero", "BrightG3", "HappyRead"];
    const word = words[Math.floor(Math.random() * words.length)];
    const digits = Math.floor(10 + Math.random() * 89);
    setCustomResetPassword(`${word}${digits}!`);
    setShowResetPassword(true);
    setResetPasswordError("");
  };

  const executeStudentPasswordReset = async (passwordToSet: string) => {
    if (!studentForPasswordReset) return;
    const cleanPw = passwordToSet.trim();
    if (cleanPw.length < 6) {
      setResetPasswordError("Password must be at least 6 characters long.");
      return;
    }

    const targetId = studentForPasswordReset.supabaseUserId || studentForPasswordReset.id;
    setIsResettingPassword(true);
    setResetPasswordError("");

    const res = await resetStudentPassword(targetId, cleanPw);
    setIsResettingPassword(false);

    if (!res.success) {
      setResetPasswordError(res.error || "Failed to reset student password.");
      return;
    }

    setPasswordHelpIds((prev) => {
      const next = new Set(prev);
      next.delete(targetId);
      return next;
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("passwordHelpUpdated"));
    }

    setResetSuccessResult({
      name: studentForPasswordReset.name,
      email: res.email || studentForPasswordReset.email || "",
      password: res.temporaryPassword || cleanPw,
    });
    showToast("success", `Password reset for ${studentForPasswordReset.name}.`);
  };

  const handleCopyResetCredentials = () => {
    if (!resetSuccessResult) return;
    const text = `ReadSmart Student Login\nName: ${resetSuccessResult.name}\nEmail: ${resetSuccessResult.email}\nNew Password: ${resetSuccessResult.password}`;
    navigator.clipboard.writeText(text);
    setCopiedResetCreds(true);
    setTimeout(() => setCopiedResetCreds(false), 2500);
  };

  const studentsNeedingPasswordHelp = activeStudents.filter((s) =>
    passwordHelpIds.has(s.supabaseUserId || s.id)
  );

  const checkStudentOnline = (st: EnrolledStudent) => {
    const sid = st.supabaseUserId || st.id;
    const cleanName = (st.name || "").toLowerCase().trim();
    const cleanEmail = (st.email || "").toLowerCase().trim();

    if (sid && liveOnlineIds.has(sid)) return true;
    if (cleanName && liveOnlineIds.has(cleanName)) return true;
    if (cleanEmail && liveOnlineIds.has(cleanEmail)) return true;

    const checkBroadcast = (k?: string) => Boolean(k && recentBroadcasts[k] && Date.now() - recentBroadcasts[k] < 45000);
    if (checkBroadcast(sid) || checkBroadcast(cleanName) || checkBroadcast(cleanEmail)) return true;

    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("readsmart_online_students");
        if (raw) {
          const map = JSON.parse(raw);
          const now = Date.now();
          if ((sid && map[sid] && now - map[sid] < 45000) ||
              (cleanName && map[cleanName] && now - map[cleanName] < 45000) ||
              (cleanEmail && map[cleanEmail] && now - map[cleanEmail] < 45000)) {
            return true;
          }
        }
        const userRaw = localStorage.getItem("readsmart_current_user");
        if (userRaw) {
          const u = JSON.parse(userRaw);
          if (u?.role === "student") {
            if ((sid && u.id === sid) || (cleanName && u.fullName?.toLowerCase().trim() === cleanName) || (cleanEmail && u.email?.toLowerCase().trim() === cleanEmail)) {
              return true;
            }
          }
        }
      } catch {}
    }

    if (st.isOnline) return true;
    if (st.lastActiveIso) {
      const diffMs = Date.now() - new Date(st.lastActiveIso).getTime();
      if (diffMs >= 0 && diffMs < 15 * 60 * 1000) return true;
    }
    const la = (st.lastActive || "").toLowerCase();
    return (
      la.includes("just now") ||
      la.includes("online") ||
      /^[1-9]\d?m ago/.test(la)
    );
  };

  const exportCSV = () => {
    if (filteredStudents.length === 0) return;
    const headers = "Student ID,Name,Gender,Email,Section,Current Badge,Comprehension %,Quizzes Cleared,Status\n";
    const rows = filteredStudents
      .map(
        (s) =>
          `"${s.id}","${s.name}","${s.gender}","${s.email || ""}","${s.section}","${s.currentBadge}","${s.comprehension}","${s.quizzesPassed}","${s.status}"`
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Students_Roster_${selectedSection}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const enrolledStudentToInterventionPupil = (s: EnrolledStudent): InterventionPupil => {
    const compVal = parseFloat(s.comprehension.replace("%", "")) || s.accuracyRaw || 0;
    const passedCount = parseInt(s.quizzesPassed.split("/")[0]) || 0;
    const totalCount = parseInt(s.quizzesPassed.split("/")[1]) || 16;
    const statusLower = s.status.toLowerCase();

    let riskLevel: "critical" | "watchlist" | "mastering" = "mastering";
    let struggleReason = "Excelling at comprehension benchmark with consistent participation.";
    let recommendedAction = "Challenge with Higher Stage Story Passages & Bonus Accolades.";

    if (s.isAllStagesCompleted || compVal >= 85) {
      riskLevel = "mastering";
      struggleReason = s.isAllStagesCompleted
        ? "Stage 5 Completed! All reading stages mastered with stellar comprehension."
        : `High comprehension (${compVal}%) with consistent quiz mastery.`;
      recommendedAction = "Challenge with Advanced Vocabulary & Story Exploration.";
    } else if (
      statusLower.includes("review") ||
      statusLower.includes("critical") ||
      statusLower.includes("practice") ||
      compVal < 70
    ) {
      riskLevel = "critical";
      struggleReason = `Low average comprehension (${compVal}%). Needs reading consistency support.`;
      recommendedAction = "Assign Guided Starter Passage with Hint Narration & Review.";
    } else {
      riskLevel = "watchlist";
      struggleReason = `Borderline score (${compVal}%). Needs reading consistency support.`;
      recommendedAction = "Encourage Stage Final Review & Story Reading Rhythm.";
    }

    const resolvedId = s.supabaseUserId || s.id;
    return {
      studentId: resolvedId,
      studentName: s.name,
      avatar: s.avatar || (s.gender === "Female" ? "👧" : "👦"),
      section: s.section,
      comprehensionPct: Math.round(compVal),
      quizzesPassed: passedCount,
      failedAttemptsCount: Math.max(0, (s.accuracyRaw && s.accuracyRaw < 70) ? 1 : 0),
      lastActiveDate: s.lastActiveIso || s.lastActive || new Date().toISOString(),
      daysInactive: s.lastActive?.toLowerCase().includes("today") ? 0 : 1,
      riskLevel,
      struggleReason,
      recommendedAction,
    };
  };

  const handleOpenRecord = (s: EnrolledStudent) => {
    const rawPrefix = s.id.replace(/^STU-/i, "").toLowerCase().trim();
    const existingPupil = radarPupils.find((p) => {
      const matchId =
        (s.supabaseUserId && p.studentId === s.supabaseUserId) ||
        p.studentId === s.id ||
        (rawPrefix && p.studentId.toLowerCase().startsWith(rawPrefix));
      const matchName = p.studentName.toLowerCase().trim() === s.name.toLowerCase().trim();
      return matchId || matchName;
    });

    const pupilData: InterventionPupil = existingPupil
      ? { ...existingPupil }
      : enrolledStudentToInterventionPupil(s);

    if (s.supabaseUserId) {
      pupilData.studentId = s.supabaseUserId;
    }

    setSelectedPupilForRecord(pupilData);
    setSelectedReportForRecord({
      studentId: s.supabaseUserId || pupilData.studentId || s.id,
      name: s.name,
      email: s.email,
      section: s.section,
      gender: s.gender,
      currentBadge: s.currentBadge,
      comprehensionPct: s.comprehension,
      readingSpeed: s.readingSpeed,
      quizzesPassed: s.quizzesPassed,
      status: s.status as any,
      lastActive: s.lastActive,
      avatar: s.avatar,
      totalXp: s.totalXp,
      isAllStagesCompleted: s.isAllStagesCompleted,
    });
  };

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteMessage.trim() || !selectedPupilForNote) return;

    setIsSendingNote(true);
    const user = getCurrentUser();
    const teacherName = user?.fullName || "Your Teacher";
    const teacherId = user?.id || undefined;
    const isPraise = selectedPupilForNote.riskLevel === "mastering";

    await sendTeacherGuidanceNote({
      studentId: selectedPupilForNote.studentId,
      teacherId,
      teacherName,
      title: isPraise ? `Teacher Praise from ${teacherName} ⭐` : `Teacher Guidance Note from ${teacherName} 📝`,
      message: noteMessage.trim(),
      recommendation: selectedPupilForNote.recommendedAction,
      type: isPraise ? "praise" : "guidance_note",
    });

    setIsSendingNote(false);
    setNoteSentSuccess(true);
    setTimeout(() => {
      setSelectedPupilForNote(null);
      setNoteSentSuccess(false);
      setNoteMessage("");
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header (Matching Sidebar "Student Records") */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
            Student Records
          </h1>
        </div>
        {actionBanner && (
          <div
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 shadow-2xs animate-in fade-in duration-200 ${
              actionBanner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{actionBanner.text}</span>
          </div>
        )}
      </div>

      {/* Pending Student Password Help Requests Alert Banner */}
      {studentsNeedingPasswordHelp.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center flex-shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black text-amber-950">
                {studentsNeedingPasswordHelp.length}{" "}
                {studentsNeedingPasswordHelp.length === 1
                  ? "Student Requested Password Help"
                  : "Students Requested Password Help"}
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                {studentsNeedingPasswordHelp.map((s) => `${s.name} (${s.section})`).join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-end sm:self-center">
            {studentsNeedingPasswordHelp.slice(0, 2).map((s) => (
              <Button
                key={s.supabaseUserId || s.id}
                type="button"
                size="sm"
                onClick={() => openPasswordResetModal(s)}
                className="h-8 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Reset {s.name.split(" ")[0]}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Section Selector Tabs Bar with Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-2 bg-slate-100/80 rounded-2xl border border-slate-200/80">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-500 px-2 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>Sections:</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedSection("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedSection === "all"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
            }`}
          >
            All Sections ({activeStudents.length})
          </button>

          {safeSections.map((sec) => {
            const count = activeStudents.filter(
              (s) => s.section?.trim().toLowerCase() === sec.trim().toLowerCase()
            ).length;
            const isSelected = selectedSection.trim().toLowerCase() === sec.trim().toLowerCase();

            return (
              <div
                key={sec}
                className={`inline-flex items-center rounded-xl transition-all ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSection(sec)}
                  className="flex items-center gap-1.5 pl-3.5 pr-1.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <span>{sec}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                      isSelected ? "bg-blue-700 text-white" : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingSectionName(sec);
                    setEditSectionInput(sec);
                    setEditSectionError("");
                  }}
                  title={`Edit section name "${sec}"`}
                  aria-label={`Edit section name ${sec}`}
                  className={`pr-2.5 pl-1 py-1.5 rounded-r-xl transition-colors cursor-pointer ${
                    isSelected
                      ? "text-blue-100 hover:text-white"
                      : "text-slate-400 hover:text-blue-600"
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Section Actions: Edit Selected Section + Add Section */}
        <div className="flex items-center gap-2 flex-wrap self-start lg:self-auto">
          {selectedSection !== "all" && (
            <button
              type="button"
              onClick={() => {
                setEditingSectionName(selectedSection);
                setEditSectionInput(selectedSection);
                setEditSectionError("");
              }}
              className="text-xs font-bold text-slate-700 hover:text-blue-700 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all shadow-2xs cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-blue-600" />
              <span>Edit Section</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setNewSectionInput("");
              setSectionModalError("");
              setIsAddSectionOpen(true);
            }}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1 px-3 py-1.5 rounded-xl transition-all shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>Add New Section</span>
          </button>
        </div>
      </div>

      {/* 3. Search, Alphabetical Sort & Status Filter Controls */}
      <div className="dashboard-card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full xl:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student by name, ID, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 bg-slate-50/70 border border-slate-200 rounded-xl pl-9 pr-4 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
            />
          </div>

          {/* Sort Controls (Alphabetical A-Z / Z-A & Score) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) => (prev === "name-asc" ? "name-desc" : "name-asc"))
              }
              title={sortBy === "name-asc" ? "Sorted A to Z (click for Z to A)" : "Sort Alphabetically A to Z"}
              className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                sortBy === "name-asc" || sortBy === "name-desc"
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {sortBy === "name-desc" ? (
                <ArrowDownZA className="w-3.5 h-3.5 text-blue-600" />
              ) : (
                <ArrowUpAZ className="w-3.5 h-3.5 text-blue-600" />
              )}
              <span>{sortBy === "name-desc" ? "Z–A" : "A–Z"}</span>
            </button>

            <select
              aria-label="Sort students"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "name-asc" | "name-desc" | "comp-desc" | "comp-asc" | "default"
                )
              }
              className="h-9 bg-slate-50/70 border border-slate-200 rounded-xl px-2.5 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
            >
              <option value="name-asc">Sort: Name (A–Z)</option>
              <option value="name-desc">Sort: Name (Z–A)</option>
              <option value="comp-desc">Sort: Highest Score</option>
              <option value="comp-asc">Sort: Lowest Score</option>
              <option value="default">Sort: Newest Enrolled</option>
            </select>
          </div>
        </div>

        {/* Status Filter Segmented Control (with DepEd passing criteria) */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl text-xs flex-wrap self-start sm:self-auto border border-slate-200/60">
          <button
            type="button"
            onClick={() => setFilterStatus("all")}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer font-bold ${
              filterStatus === "all"
                ? "bg-white text-slate-900 shadow-2xs font-black"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All ({sectionStudents.length})
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus("mastering")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
              filterStatus === "mastering"
                ? "bg-emerald-600 text-white shadow-2xs font-black"
                : "text-emerald-700 hover:bg-emerald-50 font-semibold"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                filterStatus === "mastering" ? "bg-white" : "bg-emerald-500"
              }`}
            />
            <span>{masteringCount} Mastering (≥85%)</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus("on track")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
              filterStatus === "on track"
                ? "bg-blue-600 text-white shadow-2xs font-black"
                : "text-blue-700 hover:bg-blue-50 font-semibold"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                filterStatus === "on track" ? "bg-white" : "bg-blue-500"
              }`}
            />
            <span>{onTrackCount} On Track (70–84%)</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus("needs review")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
              filterStatus === "needs review"
                ? "bg-rose-600 text-white shadow-2xs font-black"
                : "text-rose-700 hover:bg-rose-50 font-semibold"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                filterStatus === "needs review" ? "bg-white" : "bg-rose-500"
              }`}
            />
            <span>{needsReviewCount} Needs Review (&lt;70%)</span>
          </button>
        </div>
      </div>

      {/* 4. Enrolled Students Roster Table */}
      <div className="dashboard-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              {selectedSection === "all" ? "All Enrolled Students" : `Students in ${selectedSection}`}
            </h3>
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full ml-1">
              Showing {filteredStudents.length} of {activeStudents.length} Students
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
            <Link
              href={
                selectedSection && selectedSection !== "all"
                  ? `/teacher/students/enroll?section=${encodeURIComponent(selectedSection)}`
                  : "/teacher/students/enroll"
              }
              className="h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{selectedSection !== "all" ? `Add Student to ${selectedSection}` : "Add Student"}</span>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setArchiveSearchTerm("");
                setStudentPendingDelete(null);
                setIsArchiveModalOpen(true);
              }}
              className="h-8 px-3 rounded-xl border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-xs font-bold text-amber-900 flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5 text-amber-600" />
              <span>Archived ({archivedStudents.length})</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={exportCSV}
              className="h-8 px-3 rounded-xl border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Export Roster (CSV)</span>
            </Button>
          </div>
        </div>

        {loading ? (
          <TableRosterSkeleton />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() =>
                        setSortBy((prev) => (prev === "name-asc" ? "name-desc" : "name-asc"))
                      }
                      className="inline-flex items-center gap-1 hover:text-slate-700 uppercase tracking-wider cursor-pointer"
                      title="Toggle alphabetical sort"
                    >
                      <span>Student Name &amp; ID</span>
                      {sortBy === "name-asc" ? (
                        <ArrowUpAZ className="w-3.5 h-3.5 text-blue-600" />
                      ) : sortBy === "name-desc" ? (
                        <ArrowDownZA className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3">Student Email</th>
                  <th className="py-3 px-3">Enrolled Section</th>
                  <th className="py-3 px-3">Active Badge Milestone</th>
                  <th className="py-3 px-3">Comprehension %</th>
                  <th className="py-3 px-3">Quizzes Cleared</th>
                  <th className="py-3 px-3">Intervention Status</th>
                  <th className="py-3 px-3 text-center">Individual Record</th>
                  <th className="py-3 px-3 text-center">Star Reader Award</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                  <th className="py-3 px-4 text-right">Last Session</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No students found in this section. Click <strong>&quot;Add Student&quot;</strong> to add one.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const isCompletedAllStages = Boolean(s.isAllStagesCompleted);
                    const needsPwHelp = passwordHelpIds.has(s.supabaseUserId || s.id);

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenRecord(s)}
                            className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-hidden"
                            title={`View individual record for ${s.name}`}
                          >
                            <div className="relative flex-shrink-0">
                              <StudentAvatar
                                avatar={s.avatar || (s.gender === "Female" ? "👧" : "👦")}
                                name={s.name}
                                size="xs"
                                className="flex-shrink-0 group-hover:ring-2 group-hover:ring-blue-400 transition-all"
                              />
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                                  checkStudentOnline(s) ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
                                }`}
                                title={checkStudentOnline(s) ? "Online Now" : "Offline"}
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-900 font-bold group-hover:text-blue-600 transition-colors">
                                  {s.name}
                                </span>
                                {checkStudentOnline(s) && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <span>Online</span>
                                  </span>
                                )}
                                {needsPwHelp && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                                    <KeyRound className="w-2.5 h-2.5" />
                                    <span>PW Help</span>
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {s.id} · {s.gender}
                              </span>
                            </div>
                          </button>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {s.email ? (
                            <span
                              className="font-mono text-[11px] text-blue-700 bg-blue-50/70 border border-blue-100 px-2 py-0.5 rounded-md inline-block max-w-[200px] truncate"
                              title={s.email}
                            >
                              {s.email}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-normal text-[11px]">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 font-semibold whitespace-nowrap">
                          {s.section}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {isCompletedAllStages ? (
                            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <Trophy className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                              <span>Stage 5 Completed</span>
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {s.currentBadge}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                          {s.comprehension}
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {s.quizzesPassed}
                        </td>

                        <td className="py-3.5 px-3 font-semibold text-slate-700 whitespace-nowrap">
                          {s.status}
                        </td>

                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenRecord(s)}
                            className="h-8 px-3 rounded-lg border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                            title={`View individual evaluation record and quiz attempts for ${s.name}`}
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                            <span>View Record</span>
                          </Button>
                        </td>

                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          {isCompletedAllStages ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedCertificateStudent(s)}
                              className="h-8 px-3 rounded-lg border-amber-300 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                              title="View and Print Official Star Reader Certificate"
                            >
                              <Trophy className="w-3.5 h-3.5 fill-amber-500 text-amber-700" />
                              <span>View Award</span>
                            </Button>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              In Progress
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openPasswordResetModal(s)}
                              className={`h-8 px-2.5 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors ${
                                needsPwHelp
                                  ? "border-amber-400 bg-amber-100 hover:bg-amber-200 text-amber-900"
                                  : "border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-600 hover:text-blue-700"
                              }`}
                              title={`Reset password for ${s.name}`}
                            >
                              <KeyRound className={`w-3.5 h-3.5 ${needsPwHelp ? "text-amber-700" : "text-blue-600"}`} />
                              <span>Reset PW</span>
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setStudentPendingArchive(s)}
                              className="h-8 px-2.5 rounded-lg border-slate-200 hover:border-amber-400 hover:bg-amber-50 text-slate-600 hover:text-amber-800 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                              title={`Archive ${s.name}`}
                            >
                              <Archive className="w-3.5 h-3.5 text-amber-600" />
                              <span>Archive</span>
                            </Button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right text-slate-400 whitespace-nowrap">
                          {s.lastActive}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Student Individual Evaluation Record Modal ─────────────────── */}
      <StudentRecordModal
        isOpen={Boolean(selectedPupilForRecord)}
        onClose={() => {
          setSelectedPupilForRecord(null);
          setSelectedReportForRecord(null);
        }}
        pupil={selectedPupilForRecord}
        report={selectedReportForRecord}
        onOpenGuidanceNote={(pupil) => {
          setSelectedPupilForRecord(null);
          setSelectedPupilForNote(pupil);
        }}
      />

      {/* ── Teacher Guidance & Praise Dispatch Modal ──────────────────── */}
      {selectedPupilForNote && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedPupilForNote(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedPupilForNote.riskLevel === "mastering"
                    ? `Dispatch Praise to ${selectedPupilForNote.studentName}`
                    : `Dispatch Guidance Note to ${selectedPupilForNote.studentName}`}
                </h3>
                <p className="text-xs text-slate-400">{selectedPupilForNote.section}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPupilForNote(null)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {noteSentSuccess ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-black text-slate-900">Guidance Note Dispatched!</h4>
                <p className="text-xs text-slate-500">The encouragement advice has been sent to the student.</p>
              </div>
            ) : (
              <form onSubmit={handleSendNote} className="space-y-4">
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                  <strong>Intervention Recommendation:</strong> {selectedPupilForNote.recommendedAction}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Teacher Encouragement &amp; Hint Message</label>
                  <textarea
                    rows={3}
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                    placeholder="e.g., Great job! Keep up the momentum or review challenging words."
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedPupilForNote(null)}
                    className="rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSendingNote}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>{isSendingNote ? "Sending..." : "Send Note to Student"}</span>
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Star Reader Certificate Modal for Teachers */}
      <CertificateModal
        isOpen={!!selectedCertificateStudent}
        onClose={() => setSelectedCertificateStudent(null)}
        studentName={selectedCertificateStudent?.name || "Student"}
        section={selectedCertificateStudent?.section || "Grade 3-A"}
        autoPlayAudio={false}
      />

      {/* ── Add New Section Modal ─────────────────────────────────────── */}
      {isAddSectionOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => !isSavingSection && setIsAddSectionOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-black text-slate-900">Add New Section</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddSectionOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSectionSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="newSectionName" className="text-xs font-bold text-slate-700 block">
                  Section Name
                </label>
                <input
                  id="newSectionName"
                  type="text"
                  autoFocus
                  value={newSectionInput}
                  onChange={(e) => {
                    setNewSectionInput(e.target.value);
                    setSectionModalError("");
                  }}
                  placeholder="e.g. Grade 3-C or Grade 3-Mabini"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                {sectionModalError && (
                  <p className="text-xs font-semibold text-rose-600">{sectionModalError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingSection}
                  onClick={() => setIsAddSectionOpen(false)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingSection}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {isSavingSection ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{isSavingSection ? "Saving..." : "Add Section"}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Section Name Modal ───────────────────────────────────── */}
      {editingSectionName && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => !isSavingSection && setEditingSectionName(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-black text-slate-900">Edit Section Name</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSectionName(null)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSectionSubmit} className="space-y-4">
              <p className="text-xs text-slate-500">
                Renaming <strong className="text-slate-800">{editingSectionName}</strong> will automatically update all enrolled students, archived records, and section-assigned lessons.
              </p>

              <div className="space-y-1.5">
                <label htmlFor="editSectionName" className="text-xs font-bold text-slate-700 block">
                  New Section Name
                </label>
                <input
                  id="editSectionName"
                  type="text"
                  autoFocus
                  value={editSectionInput}
                  onChange={(e) => {
                    setEditSectionInput(e.target.value);
                    setEditSectionError("");
                  }}
                  placeholder="Enter updated section name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                {editSectionError && (
                  <p className="text-xs font-semibold text-rose-600">{editSectionError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingSection}
                  onClick={() => setEditingSectionName(null)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingSection}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {isSavingSection ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{isSavingSection ? "Updating..." : "Save Changes"}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Teacher-Assisted One-Click Student Password Reset Modal ──── */}
      {studentForPasswordReset && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => !isResettingPassword && setStudentForPasswordReset(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center flex-shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Reset Student Password
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {studentForPasswordReset.name} · {studentForPasswordReset.section}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStudentForPasswordReset(null)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetSuccessResult ? (
              /* Success Credentials Card */
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1.5">
                  <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
                  <h4 className="text-sm font-black text-emerald-950">
                    Password Updated Immediately!
                  </h4>
                  <p className="text-xs text-emerald-800">
                    Share these login details with <strong>{resetSuccessResult.name}</strong> so they can sign in right away.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-semibold">Student Email:</span>
                    <span className="font-mono font-bold text-blue-700 truncate">
                      {resetSuccessResult.email || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-semibold">New Password:</span>
                    <span className="font-mono font-black text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                      {resetSuccessResult.password}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyResetCredentials}
                    className="flex-1 h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedResetCreds ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedResetCreds ? "Copied!" : "Copy Login Card"}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setStudentForPasswordReset(null)}
                    className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              /* Reset Options Form */
              <div className="space-y-4">
                {/* Student Summary Pill */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <StudentAvatar
                    avatar={
                      studentForPasswordReset.avatar ||
                      (studentForPasswordReset.gender === "Female" ? "👧" : "👦")
                    }
                    name={studentForPasswordReset.name}
                    size="xs"
                    className="flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {studentForPasswordReset.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      {studentForPasswordReset.email || studentForPasswordReset.id}
                    </p>
                  </div>
                </div>

                {resetPasswordError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                    {resetPasswordError}
                  </div>
                )}

                {/* Option 1: 1-Click Default Reset */}
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-blue-900">
                      Quick 1-Click Default Reset
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-700">
                      Student2026!
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-800/90">
                    Instantly resets the student&apos;s password back to the standard class default.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isResettingPassword}
                    onClick={() => executeStudentPasswordReset("Student2026!")}
                    className="w-full h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isResettingPassword ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isResettingPassword
                        ? "Resetting Password..."
                        : "Reset to Default (Student2026!)"}
                    </span>
                  </Button>
                </div>

                {/* Divider */}
                <div className="relative flex items-center justify-center">
                  <div className="border-t border-slate-200 w-full" />
                  <span className="bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                    Or Set Custom Password
                  </span>
                  <div className="border-t border-slate-200 w-full" />
                </div>

                {/* Option 2: Custom Temporary Password */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    executeStudentPasswordReset(customResetPassword);
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="customResetPassword"
                        className="text-xs font-bold text-slate-700"
                      >
                        Custom Temporary Password
                      </label>
                      <button
                        type="button"
                        onClick={generateFriendlyPassword}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Generate Easy Password</span>
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="customResetPassword"
                        type={showResetPassword ? "text" : "password"}
                        value={customResetPassword}
                        onChange={(e) => {
                          setCustomResetPassword(e.target.value);
                          setResetPasswordError("");
                        }}
                        placeholder="Min. 6 characters"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 text-sm font-mono font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword((prev) => !prev)}
                        aria-label={showResetPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      >
                        {showResetPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isResettingPassword}
                      onClick={() => setStudentForPasswordReset(null)}
                      className="rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      disabled={isResettingPassword}
                      className="rounded-xl border-blue-300 bg-blue-50/60 hover:bg-blue-100 text-blue-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Save Custom Password</span>
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Confirm Archive Student Modal ─────────────────────────────── */}
      {studentPendingArchive && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => !busyStudentId && setStudentPendingArchive(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center flex-shrink-0">
                <Archive className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-900">
                  Archive {studentPendingArchive.name}?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  This will remove <strong>{studentPendingArchive.name}</strong> ({studentPendingArchive.section}) from your active roster and reports. You can restore or permanently delete this student anytime inside <strong>Archived Students</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(busyStudentId)}
                onClick={() => setStudentPendingArchive(null)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={Boolean(busyStudentId)}
                onClick={handleConfirmArchive}
                className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {busyStudentId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                <span>{busyStudentId ? "Archiving..." : "Archive Student"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Archived Students Popup Modal (Restore or Delete Permanently) ─ */}
      {isArchiveModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => !busyStudentId && setIsArchiveModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center">
                  <Archive className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Archived Students ({archivedStudents.length})
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Restore archived students back to their section or permanently delete their records.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudentPendingDelete(null);
                  setIsArchiveModalOpen(false);
                }}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search bar inside Archived Modal */}
            <div className="px-6 py-3 border-b border-slate-100 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search archived students by name, email, or section..."
                  value={archiveSearchTerm}
                  onChange={(e) => setArchiveSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>
            </div>

            {/* Permanent Delete Confirmation Banner */}
            {studentPendingDelete && (
              <div className="mx-6 mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-900">
                    <p className="font-black">
                      Permanently delete {studentPendingDelete.name}?
                    </p>
                    <p className="text-rose-700 mt-0.5">
                      This permanently removes the student account, quiz attempts, and badge progress and cannot be undone.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={Boolean(busyStudentId)}
                    onClick={() => setStudentPendingDelete(null)}
                    className="h-8 rounded-lg text-xs font-bold bg-white cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={Boolean(busyStudentId)}
                    onClick={handleConfirmPermanentDelete}
                    className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {busyStudentId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    <span>{busyStudentId ? "Deleting..." : "Delete Permanently"}</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Archived Roster List */}
            <div className="p-6 overflow-y-auto flex-1">
              {filteredArchivedStudents.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Archive className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">
                    {archivedStudents.length === 0
                      ? "No archived students yet"
                      : "No archived students match your search"}
                  </p>
                  <p className="text-xs text-slate-400">
                    Use the Archive button on any active student row to move them here first before deleting.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {filteredArchivedStudents.map((s) => {
                    const uid = s.supabaseUserId || s.id;
                    const isBusy = busyStudentId === uid;
                    return (
                      <div
                        key={uid}
                        className="p-3.5 bg-white hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <StudentAvatar
                            avatar={s.avatar || (s.gender === "Female" ? "👧" : "👦")}
                            name={s.name}
                            size="xs"
                            className="flex-shrink-0 opacity-80"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {s.name}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {s.section}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {s.email || s.id} · Comprehension: {s.comprehension}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleRestoreStudent(s)}
                            className="h-8 px-3 rounded-lg border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 text-emerald-800 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                            <span>Restore</span>
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setStudentPendingDelete(s)}
                            className="h-8 px-3 rounded-lg border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStudentPendingDelete(null);
                  setIsArchiveModalOpen(false);
                }}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}
