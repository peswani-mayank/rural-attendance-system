// GET /api/attendance — Fetches the latest 50 synced attendance sessions from MongoDB (optionally filtered by date or classId).
import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Attendance from "@/models/Attendance";

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    // Optional query filters (?date=YYYY-MM-DD&classId=...)
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const classId = searchParams.get("classId");

    const query: any = {};
    if (date) query.date = date;
    if (classId) query.classId = classId;

    // Return newest sessions first, capped at 50 documents
    const records = await Attendance.find(query).sort({ createdAt: -1 }).limit(50);
    return NextResponse.json({ success: true, data: records });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch attendance" },
      { status: 500 }
    );
  }
}

