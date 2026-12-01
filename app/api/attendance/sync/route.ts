// POST /api/attendance/sync — Batch-upserts queued offline attendance sessions from IndexedDB into MongoDB.
import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Attendance from "@/models/Attendance";

interface SyncRecordPayload {
  studentId: string;
  studentName: string;
  rollNumber: string;
  photoUrl?: string;
  status: "present" | "absent" | "late";
  confidence?: number;
  verified?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    // Paragraph 1: Parse the array of offline attendance sessions sent by syncPendingAttendance()
    const body = await req.json();
    const { sessions } = body;

    if (!Array.isArray(sessions) || sessions.length === 0) {
      return NextResponse.json({ success: true, count: 0, message: "No sessions to sync." });
    }

    // Paragraph 2: Connect to MongoDB; return 503 if unavailable so client keeps sessions in offline queue
    try {
      await connectToDatabase();
    } catch (dbError) {
      console.warn("[Sync API] Central database connection unavailable:", dbError);
      return NextResponse.json(
        { error: "Central database unavailable. Offline records retained in device queue." },
        { status: 503 }
      );
    }

    let syncedCount = 0;

    // Paragraph 3: Idempotently upsert each session by unique sessionId so retries never create duplicates
    for (const session of sessions) {
      await Attendance.findOneAndUpdate(
        { sessionId: session.sessionId },
        {
          sessionId: session.sessionId,
          classId: String(session.classId),
          className: session.className,
          section: session.section,
          date: session.date,
          photoUrl: session.photoDataUrl || "",
          records: (session.records || []).map((r: SyncRecordPayload) => ({
            studentId: String(r.studentId),
            studentName: r.studentName,
            rollNumber: r.rollNumber,
            photoUrl: r.photoUrl || "",
            status: r.status,
            confidence: r.confidence || 0,
            verified: r.verified !== false,
          })),
          totalPresent: session.totalPresent,
          totalAbsent: session.totalAbsent,
          takenBy: session.takenBy || "Teacher",
          syncStatus: "synced",
          syncedAt: new Date(),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      syncedCount++;
    }

    // Paragraph 4: Confirm total synchronized count so browser can mark local IndexedDB items synced=true
    return NextResponse.json({
      success: true,
      syncedCount,
      message: `Successfully synchronized ${syncedCount} session(s).`,
    });
  } catch (error: unknown) {
    console.error("[Sync API] Error processing sync:", error);
    const message = error instanceof Error ? error.message : "Failed to sync attendance sessions";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

