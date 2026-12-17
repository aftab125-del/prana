import { NextRequest, NextResponse } from "next/server";
import { getInboxMap } from "@/lib/abdm/inboxStore";

export async function GET(req: NextRequest) {
  const abhaAddress = req.nextUrl.searchParams.get("abhaAddress") ?? "";
  if (!abhaAddress) {
    return NextResponse.json({ items: [] });
  }
  const inbox = getInboxMap();
  const items = inbox.get(abhaAddress) ?? [];
  return NextResponse.json({ items });
}

export async function DELETE(req: NextRequest) {
  const abhaAddress = req.nextUrl.searchParams.get("abhaAddress") ?? "";
  if (abhaAddress) {
    getInboxMap().delete(abhaAddress);
  }
  return NextResponse.json({ cleared: true });
}
