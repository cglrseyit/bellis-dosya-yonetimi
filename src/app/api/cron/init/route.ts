import { NextResponse } from "next/server";
import { initCronJobs } from "@/lib/cron";

// This route is called once on server startup to initialize cron jobs
// In production, call this from your startup script or use a proper scheduler

let initialized = false;

export async function GET() {
  if (!initialized) {
    initCronJobs();
    initialized = true;
    return NextResponse.json({ success: true, message: "Cron jobs initialized" });
  }
  return NextResponse.json({ success: true, message: "Already initialized" });
}
