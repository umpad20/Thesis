import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { encodeArchivedSection } from "@/utils/student-archive";

function replaceTargetSectionToken(
  targetSection: string | null | undefined,
  oldName: string,
  newName: string
): string | null {
  if (!targetSection) return null;
  const trimmed = targetSection.trim();
  if (!trimmed || trimmed === "all" || trimmed === "all_my_sections") return null;

  const parts = trimmed.split(",").map((s) => s.trim()).filter(Boolean);
  let changed = false;
  const updated = parts.map((part) => {
    if (part.toLowerCase() === oldName.toLowerCase()) {
      changed = true;
      return newName;
    }
    return part;
  });

  return changed ? updated.join(", ") : null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get("teacherId");

    const supabase = createAdminClient();

    let query = supabase
      .from("teacher_sections")
      .select("section_name, teacher_id")
      .order("section_id", { ascending: true });

    if (teacherId) {
      query = query.eq("teacher_id", teacherId);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ sections: ["Grade 3-A"] });
    }

    let sections = (data || []).map((row) => row.section_name);

    if (sections.length === 0) {
      sections = ["Grade 3-A"];
    }

    return NextResponse.json({ sections });
  } catch {
    return NextResponse.json({ sections: ["Grade 3-A"] });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sectionName, teacherId } = body;

    const cleanSection = sectionName?.trim();
    if (!cleanSection) {
      return NextResponse.json(
        { error: "Section name is required" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Insert section into Supabase for this teacher
    await supabase
      .from("teacher_sections")
      .insert({
        section_name: cleanSection,
        teacher_id: teacherId || null,
      });

    // Fetch updated sections for this teacher
    let query = supabase
      .from("teacher_sections")
      .select("section_name")
      .order("section_id", { ascending: true });

    if (teacherId) {
      query = query.eq("teacher_id", teacherId);
    }

    const { data } = await query;
    const sections = (data || []).map((row) => row.section_name);
    if (!sections.includes(cleanSection)) {
      sections.push(cleanSection);
    }

    return NextResponse.json({ sections });
  } catch {
    return NextResponse.json({ error: "Failed to add section" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { oldSectionName, newSectionName, teacherId } = body;

    const cleanOld = String(oldSectionName || "").trim();
    const cleanNew = String(newSectionName || "").trim();

    if (!cleanOld || !cleanNew) {
      return NextResponse.json(
        { error: "Both current and new section names are required." },
        { status: 400 }
      );
    }

    if (cleanNew.startsWith("__ARCHIVED__")) {
      return NextResponse.json(
        { error: "Invalid section name." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Fetch existing sections for this teacher to check duplicates
    let existingQuery = supabase
      .from("teacher_sections")
      .select("section_id, section_name, teacher_id")
      .order("section_id", { ascending: true });

    if (teacherId) {
      existingQuery = existingQuery.eq("teacher_id", teacherId);
    }

    const { data: existingRows } = await existingQuery;
    const rows = existingRows || [];

    const duplicate = rows.find(
      (r) =>
        r.section_name.trim().toLowerCase() === cleanNew.toLowerCase() &&
        r.section_name.trim().toLowerCase() !== cleanOld.toLowerCase()
    );

    if (duplicate) {
      return NextResponse.json(
        { error: `A section named "${cleanNew}" already exists.` },
        { status: 400 }
      );
    }

    // 2. Update or insert row in teacher_sections
    const targetRow = rows.find(
      (r) => r.section_name.trim().toLowerCase() === cleanOld.toLowerCase()
    );

    if (targetRow) {
      const { error: updateErr } = await supabase
        .from("teacher_sections")
        .update({ section_name: cleanNew })
        .eq("section_id", targetRow.section_id);

      if (updateErr) {
        return NextResponse.json(
          { error: updateErr.message || "Failed to rename section." },
          { status: 500 }
        );
      }
    } else {
      await supabase.from("teacher_sections").insert({
        section_name: cleanNew,
        teacher_id: teacherId || null,
      });
    }

    // 3. Update active student profiles in this section
    let activeProfUpdate = supabase
      .from("profiles")
      .update({ section: cleanNew })
      .eq("role", "student")
      .eq("section", cleanOld);

    if (teacherId) {
      activeProfUpdate = activeProfUpdate.eq("teacher_id", teacherId);
    }
    await activeProfUpdate;

    // 4. Update archived student profiles belonging to this section
    let archivedProfUpdate = supabase
      .from("profiles")
      .update({ section: encodeArchivedSection(cleanNew) })
      .eq("role", "student")
      .eq("section", encodeArchivedSection(cleanOld));

    if (teacherId) {
      archivedProfUpdate = archivedProfUpdate.eq("teacher_id", teacherId);
    }
    await archivedProfUpdate;

    // 5. Update section-scoped lessons & badges authored by this teacher
    let lessonsQuery = supabase.from("lessons").select("lesson_id, target_section");
    let badgesQuery = supabase.from("badges").select("badge_id, target_section");
    if (teacherId) {
      lessonsQuery = lessonsQuery.eq("teacher_id", teacherId);
      badgesQuery = badgesQuery.eq("teacher_id", teacherId);
    }

    const [{ data: lessonRows }, { data: badgeRows }] = await Promise.all([
      lessonsQuery,
      badgesQuery,
    ]);

    for (const row of lessonRows || []) {
      const nextTarget = replaceTargetSectionToken(row.target_section, cleanOld, cleanNew);
      if (nextTarget) {
        await supabase
          .from("lessons")
          .update({ target_section: nextTarget })
          .eq("lesson_id", row.lesson_id);
      }
    }

    for (const row of badgeRows || []) {
      const nextTarget = replaceTargetSectionToken(row.target_section, cleanOld, cleanNew);
      if (nextTarget) {
        await supabase
          .from("badges")
          .update({ target_section: nextTarget })
          .eq("badge_id", row.badge_id);
      }
    }

    // 6. Return fresh section list
    let freshQuery = supabase
      .from("teacher_sections")
      .select("section_name")
      .order("section_id", { ascending: true });

    if (teacherId) {
      freshQuery = freshQuery.eq("teacher_id", teacherId);
    }

    const { data: freshData } = await freshQuery;
    let sections = (freshData || []).map((r) => r.section_name);
    if (sections.length === 0) {
      sections = [cleanNew];
    } else if (!sections.some((s) => s.toLowerCase() === cleanNew.toLowerCase())) {
      sections.push(cleanNew);
    }

    return NextResponse.json({
      success: true,
      sections,
      oldSectionName: cleanOld,
      newSectionName: cleanNew,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to rename section";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
