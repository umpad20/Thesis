import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { isArchivedSection, extractOriginalSection } from "@/utils/student-archive";

export interface PasswordHelpRequest {
  studentId: string;
  studentName: string;
  email: string;
  section: string;
  requestedAt: string;
}

/**
 * GET /api/auth/forgot-password-help?teacherId=<uuid>
 * Returns unresolved student password help requests for a teacher's class.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get("teacherId");

    const admin = createAdminClient();

    const [{ data: reqLogs, error: reqErr }, { data: doneLogs }] = await Promise.all([
      admin
        .from("activity_logs")
        .select("user_id, action, description, created_at")
        .eq("action", "password_reset_request")
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("activity_logs")
        .select("user_id, created_at")
        .eq("action", "password_reset_completed")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (reqErr || !reqLogs || reqLogs.length === 0) {
      return NextResponse.json({ requests: [] });
    }

    // Track most recent reset completion timestamp per student
    const lastCompletedMap = new Map<string, number>();
    for (const done of doneLogs || []) {
      const sid = done.user_id;
      if (!sid) continue;
      const ts = new Date(done.created_at).getTime();
      const prev = lastCompletedMap.get(sid) || 0;
      if (ts > prev) lastCompletedMap.set(sid, ts);
    }

    // Collect latest unresolved student IDs
    const unresolvedLogs: Array<{ studentId: string; requestedAt: string }> = [];
    const seen = new Set<string>();
    for (const row of reqLogs) {
      const sid = row.user_id;
      if (!sid || seen.has(sid)) continue;
      seen.add(sid);

      const reqTime = new Date(row.created_at).getTime();
      const doneTime = lastCompletedMap.get(sid) || 0;
      if (reqTime <= doneTime) continue;

      unresolvedLogs.push({ studentId: sid, requestedAt: row.created_at });
    }

    if (unresolvedLogs.length === 0) {
      return NextResponse.json({ requests: [] });
    }

    // Load fresh student profiles to verify active status & teacher ownership
    const studentIds = unresolvedLogs.map((u) => u.studentId);
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, full_name, email, section, teacher_id")
      .in("id", studentIds);

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));
    const requests: PasswordHelpRequest[] = [];

    for (const item of unresolvedLogs) {
      const prof = profileMap.get(item.studentId);
      if (!prof || isArchivedSection(prof.section)) continue;
      if (teacherId && prof.teacher_id && prof.teacher_id !== teacherId) {
        continue;
      }

      requests.push({
        studentId: prof.id,
        studentName: prof.full_name || prof.email || "Student",
        email: prof.email || "",
        section: extractOriginalSection(prof.section),
        requestedAt: item.requestedAt,
      });
    }

    return NextResponse.json({ requests });
  } catch {
    return NextResponse.json({ requests: [] });
  }
}

/**
 * POST /api/auth/forgot-password-help
 * Allows a Grade 3 pupil on the login page to notify their teacher that they forgot their password.
 * Never reveals account existence or modifies passwords directly.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawIdentifier = String(body?.identifier || "").trim();

    if (!rawIdentifier) {
      return NextResponse.json(
        { error: "Please enter your email address or full name." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const lower = rawIdentifier.toLowerCase();

    // Look up matching student by email first, then fallback to case-insensitive full name
    let matchedStudent: {
      id: string;
      email: string;
      full_name: string | null;
      section: string | null;
      teacher_id: string | null;
    } | null = null;

    const { data: byEmail } = await admin
      .from("profiles")
      .select("id, email, full_name, section, teacher_id")
      .eq("role", "student")
      .ilike("email", lower)
      .maybeSingle();

    if (byEmail && !isArchivedSection(byEmail.section)) {
      matchedStudent = byEmail;
    } else {
      const { data: byName } = await admin
        .from("profiles")
        .select("id, email, full_name, section, teacher_id")
        .eq("role", "student")
        .ilike("full_name", rawIdentifier)
        .limit(1)
        .maybeSingle();

      if (byName && !isArchivedSection(byName.section)) {
        matchedStudent = byName;
      }
    }

    if (matchedStudent) {
      const { error: logErr } = await admin.from("activity_logs").insert({
        user_id: matchedStudent.id,
        action: "password_reset_request",
        description: `${matchedStudent.full_name || matchedStudent.email} (${extractOriginalSection(matchedStudent.section)}) requested password reset help.`,
      });
      if (logErr) {
        console.error("Failed to insert password help log:", logErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      message:
        "Your teacher has been notified! Please ask your teacher to reset your password in Student Records.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not send request right now. Please ask your teacher directly." },
      { status: 500 }
    );
  }
}
