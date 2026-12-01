/**
 * ============================================================================
 * ATTENDANCE MONGOOSE MODEL (models/Attendance.ts)
 * Defines the MongoDB schema for synced classroom attendance sessions.
 * Both classId and studentId are stored as Strings so offline IndexedDB IDs
 * (e.g., "cls-1", "stu-...") sync cleanly without ObjectId CastErrors.
 * ============================================================================
 */
import mongoose, { Schema, Model, Document } from "mongoose";

// Sub-document interface for each student's attendance status within a session
export interface IAttendanceItem {
  studentId: string;
  studentName: string;
  rollNumber: string;
  photoUrl?: string;
  status: "present" | "absent" | "late";
  confidence?: number;
  verified: boolean;
}

// Top-level session document interface stored in the "attendances" collection
export interface IAttendance extends Document {
  sessionId: string;
  classId: string;
  className: string;
  section: string;
  date: string; // YYYY-MM-DD
  photoUrl?: string;
  records: IAttendanceItem[];
  totalPresent: number;
  totalAbsent: number;
  takenBy: string; // Teacher name or id
  syncStatus: "synced" | "pending";
  syncedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Embedded sub-schema for individual student roster items (_id disabled to keep documents compact)
const AttendanceItemSchema = new Schema<IAttendanceItem>(
  {
    studentId: { type: String, required: true },
    studentName: { type: String, required: true },
    rollNumber: { type: String, required: true },
    photoUrl: { type: String },
    status: { type: String, enum: ["present", "absent", "late"], required: true },
    confidence: { type: Number, min: 0, max: 1 },
    verified: { type: Boolean, default: true },
  },
  { _id: false }
);

// Main Attendance session schema keyed by unique sessionId for idempotent upserts
const AttendanceSchema = new Schema<IAttendance>(
  {
    sessionId: { type: String, required: true, unique: true },
    classId: { type: String, required: true },
    className: { type: String, required: true },
    section: { type: String, required: true },
    date: { type: String, required: true },
    photoUrl: { type: String },
    records: [AttendanceItemSchema],
    totalPresent: { type: Number, default: 0 },
    totalAbsent: { type: Number, default: 0 },
    takenBy: { type: String, required: true },
    syncStatus: { type: String, enum: ["synced", "pending"], default: "synced" },
    syncedAt: { type: Date },
  },
  { timestamps: true }
);

// Compound index for fast filtering by classId and date
AttendanceSchema.index({ classId: 1, date: 1 });

// Clear stale Next.js HMR cached model if classId was previously registered as ObjectId
const existingAttendanceModel = mongoose.models.Attendance;
if (
  existingAttendanceModel &&
  existingAttendanceModel.schema.path("classId")?.instance !== "String"
) {
  mongoose.deleteModel("Attendance");
}

// Export existing or newly compiled Mongoose model
export const Attendance: Model<IAttendance> =
  mongoose.models.Attendance || mongoose.model<IAttendance>("Attendance", AttendanceSchema);

export default Attendance;

