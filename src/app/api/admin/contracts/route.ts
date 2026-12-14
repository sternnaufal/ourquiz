import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { contracts, db } from "@/lib/db";

const patchSchema = z.object({
  id: z.number().int().positive(),
  tier: z.enum(["biasa", "premium"]).optional(),
  endsAt: z.string().datetime().nullable().optional(),
  basePrice: z.number().int().min(0).nullable().optional(),
  resalePrice: z.number().int().min(0).nullable().optional(),
  status: z.enum(["active", "cancelled"]).optional(),
});

async function requireStaff() {
  const user = await getCurrentUser();
  return user && user.role === "admin" ? user : null;
}

/** Ubah detail atau status kontrak kerjasama (khusus admin OurQuiz). */
export async function PATCH(request: Request) {
  if (!(await requireStaff())) {
    return NextResponse.json({ success: false, error: "Akses khusus admin OurQuiz." }, { status: 403 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Data kontrak tidak valid." },
      { status: 400 },
    );
  }

  const { id, ...fields } = parsed.data;
  const updates: Partial<typeof contracts.$inferInsert> = {};
  if (fields.tier !== undefined) updates.tier = fields.tier;
  if (fields.endsAt !== undefined) updates.endsAt = fields.endsAt;
  if (fields.basePrice !== undefined) updates.basePrice = fields.basePrice;
  if (fields.resalePrice !== undefined) updates.resalePrice = fields.resalePrice;
  if (fields.status !== undefined) updates.status = fields.status;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ success: false, error: "Tidak ada perubahan yang dikirim." }, { status: 400 });
  }

  const [updated] = await db.update(contracts).set(updates).where(eq(contracts.id, id)).returning();
  if (!updated) {
    return NextResponse.json({ success: false, error: "Kontrak tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: updated });
}

/** Batalkan kontrak (?id=123). */
export async function DELETE(request: Request) {
  if (!(await requireStaff())) {
    return NextResponse.json({ success: false, error: "Akses khusus admin OurQuiz." }, { status: 403 });
  }

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "ID kontrak tidak valid." }, { status: 400 });
  }

  const [cancelled] = await db
    .update(contracts)
    .set({ status: "cancelled" })
    .where(eq(contracts.id, id))
    .returning({ id: contracts.id });

  if (!cancelled) {
    return NextResponse.json({ success: false, error: "Kontrak tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
