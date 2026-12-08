import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { extractOriginalSection } from "@/utils/student-archive";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentId, newPassword } = body as {
      studentId?: string;
      newPassword?: string;
    };

    const cleanStudentId = String(studentId || "").trim();
    const cleanPassword = String(newPassword || "").trim();

    if (!cleanStudentId) {
      return NextResponse.json(
        { error: "Student ID is required." },
        { status: 400 }
      );
    }

    if (cleanPassword.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    // 1. Verify authenticated teacher session
    const serverSupabase = await createClient();
    const {
      data: { user: actingUser },
    } = await serverSupabase.auth.getUser();

    if (!actingUser) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in as a teacher." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    const { data: actingProfile } = await admin
      .from("profiles")
      .select("role, full_name")
      .eq("id", actingUser.id)
      .maybeSingle();

    const actingRole = actingProfile?.role ?? actingUser.user_metadata?.role;
    if (actingRole !== "teacher") {
      return NextResponse.json(
        { error: "Forbidden. Only teachers can reset student passwords." },
        { status: 403 }
      );
    }

    // 2. Verify target record is a student belonging to this teacher (or unassigned)
    const { data: studentProfile, error: profErr } = await admin
      .from("profiles")
      .select("id, email, full_name, role, section, teacher_id, avatar")
      .eq("id", cleanStudentId)
      .maybeSingle();

    if (profErr || !studentProfile) {
      return NextResponse.json(
        { error: "Student account not found." },
        { status: 404 }
      );
    }

    if (studentProfile.role !== "student") {
      return NextResponse.json(
        { error: "Password reset is only permitted for student accounts." },
        { status: 403 }
      );
    }

    if (studentProfile.teacher_id && studentProfile.teacher_id !== actingUser.id) {
      return NextResponse.json(
        { error: "You can only reset passwords for students in your own class." },
        { status: 403 }
      );
    }

    // 3. Update student password in Supabase Auth via Admin API
    const { error: authUpdateErr } = await admin.auth.admin.updateUserById(
      cleanStudentId,
      {
        password: cleanPassword,
        email_confirm: true,
      }
    );

    if (authUpdateErr) {
      // Fallback: if legacy profile exists without a matching Auth record, create it cleanly
      const msg = authUpdateErr.message?.toLowerCase() || "";
      if (msg.includes("not found") && studentProfile.email) {
        const { error: createErr } = await admin.auth.admin.createUser({
          id: cleanStudentId,
          email: studentProfile.email,
          password: cleanPassword,
          email_confirm: true,
          user_metadata: {
            full_name: studentProfile.full_name,
            role: "student",
            section: extractOriginalSection(studentProfile.section),
            teacher_id: studentProfile.teacher_id || actingUser.id,
            avatar: studentProfile.avatar || "👧",
          },
        });
        if (createErr) {
          return NextResponse.json(
            { error: createErr.message || "Failed to update student password." },
            { status: 500 }
          );
        }
      } else {
        return NextResponse.json(
          { error: authUpdateErr.message || "Failed to reset student password." },
          { status: 500 }
        );
      }
    }

    // 4. Record audit trail & resolve any pending password help request
    const { error: auditErr } = await admin.from("activity_logs").insert({
      user_id: cleanStudentId,
      action: "password_reset_completed",
      description: `Teacher ${actingProfile?.full_name || "Faculty"} reset password for ${studentProfile.full_name || studentProfile.email}`,
    });
    if (auditErr) {
      console.error("Failed to log password reset audit:", auditErr.message);
    }

    return NextResponse.json({
      success: true,
      studentId: cleanStudentId,
      studentName: studentProfile.full_name || studentProfile.email,
      email: studentProfile.email,
      temporaryPassword: cleanPassword,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to reset password";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
