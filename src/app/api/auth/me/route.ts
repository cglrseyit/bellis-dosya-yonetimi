export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import { SessionUser } from "@/types";

export async function GET(request: NextRequest) {
  const response = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(
    request,
    response,
    sessionOptions
  );

  if (!session.user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ success: true, data: session.user });
}
