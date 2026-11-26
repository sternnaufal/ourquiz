import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function validationError(error: ZodError) {
  const issue = error.issues[0];
  return NextResponse.json(
    {
      error: issue?.message || "The submitted information is invalid.",
      issues: error.flatten().fieldErrors,
    },
    { status: 400 },
  );
}

export function databaseError(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("unique") || message.includes("constraint")) {
    return NextResponse.json({ error: "A record with these details already exists." }, { status: 409 });
  }
  console.error(error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
