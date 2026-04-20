export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { SessionUser } from "@/types";

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true });
  const session = await getIronSession<{ user?: SessionUser }>(
    request,
    response,
    sessionOptions
  );

  const userId = session.user?.id;
  const username = session.user?.username;

  session.destroy();

  if (userId) {
    await createLog({
      userId,
      action: "LOGOUT",
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") || undefined,
      details: `Kullanıcı çıkış yaptı: ${username}`,
    });
  }

  return response;
}
