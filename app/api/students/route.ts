// /api/students — CRUD endpoints (GET, POST upsert, DELETE) syncing student profiles and 128-D embeddings to MongoDB.
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/db";
import Student from "@/models/Student";
import Class from "@/models/Class";

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId");

    const query: Record<string, string> = {};
    if (classId && classId !== "all") {
      query.classId = classId;
    }

    const students = await Student.find(query).sort({ rollNumber: 1 });
    return NextResponse.json({ success: true, data: students });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch students";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const {
      id: clientStudentId,
      name,
      rollNumber,
      classId,
      className,
      section,
      facePhotoUrl,
      faceEmbedding,
      guardianName,
      guardianPhone,
    } = body;

    if (!name || !rollNumber || !classId) {
      return NextResponse.json(
        { success: false, error: "Name, roll number, and class are required." },
        { status: 400 }
      );
    }

    const normalizedClassId = String(classId);

    // Check for duplicate roll number in same class (excluding same student if updating)
    const duplicateFilter: Record<string, unknown> = {
      classId: normalizedClassId,
      rollNumber,
    };
    if (clientStudentId) {
      duplicateFilter.studentId = { $ne: String(clientStudentId) };
    }
    const existingDuplicate = await Student.findOne(duplicateFilter);
    if (existingDuplicate) {
      return NextResponse.json(
        {
          success: false,
          error: `Roll number ${rollNumber} already exists in this class.`,
        },
        { status: 409 }
      );
    }

    const studentPayload = {
      ...(clientStudentId ? { studentId: String(clientStudentId) } : {}),
      name,
      rollNumber,
      classId: normalizedClassId,
      className: className || "Class",
      section: section || "A",
      facePhotoUrl: facePhotoUrl || "",
      faceEmbedding: faceEmbedding || [],
      guardianName: guardianName || "",
      guardianPhone: guardianPhone || "",
      status: "active" as const,
    };

    // If clientStudentId already exists in MongoDB, update the existing profile; otherwise create a new student
    const existingByClientId = clientStudentId
      ? await Student.findOne({ studentId: String(clientStudentId) })
      : null;

    let student;
    if (existingByClientId) {
      student = await Student.findByIdAndUpdate(existingByClientId._id, studentPayload, {
        returnDocument: "after",
      });
    } else {
      student = await Student.create(studentPayload);
      // Only update Class document by _id when classId is a valid Mongo ObjectId
      if (mongoose.Types.ObjectId.isValid(normalizedClassId)) {
        await Class.findByIdAndUpdate(normalizedClassId, { $inc: { studentCount: 1 } });
      }
    }

    return NextResponse.json({ success: true, data: student });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to enroll student";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Student ID required" }, { status: 400 });
    }

    const deleted = mongoose.Types.ObjectId.isValid(id)
      ? await Student.findOneAndDelete({ $or: [{ _id: id }, { studentId: id }] })
      : await Student.findOneAndDelete({ studentId: id });
    if (deleted && mongoose.Types.ObjectId.isValid(deleted.classId)) {
      await Class.findByIdAndUpdate(deleted.classId, { $inc: { studentCount: -1 } });
    }

    return NextResponse.json({ success: true, message: "Student deleted" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete student";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

