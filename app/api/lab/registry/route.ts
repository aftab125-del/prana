import { NextResponse } from "next/server";
import { getTrustedLabRegistry } from "@/lib/abdm/labKeys";

export async function GET() {
  const labs = await getTrustedLabRegistry();
  return NextResponse.json({ labs });
}
