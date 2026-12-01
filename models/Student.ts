/**
 * ============================================================================
 * STUDENT MONGOOSE MODEL (models/Student.ts)
 * Defines the MongoDB schema for enrolled students and their 128-D face
 * descriptor arrays in the "students" collection.
 * ============================================================================
 */
import mongoose, { Schema, Model, Document } from "mongoose";

// TypeScript interface representing a persisted student document
export interface IStudent extends Document {
  studentId?: string;
  name: string;
  rollNumber: string;
  classId: string;
  className: string;
  section: string;
  facePhotoUrl?: string;
  faceEmbedding?: number[];
  guardianName?: string;
  guardianPhone?: string;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

// Mongoose schema storing string classId/studentId alongside 128-D faceEmbedding
const StudentSchema = new Schema<IStudent>(
  {
    studentId: { type: String, index: true },
    name: { type: String, required: true },
    rollNumber: { type: String, required: true },
    classId: { type: String, required: true },
    className: { type: String, required: true },
    section: { type: String, required: true, default: "A" },
    facePhotoUrl: { type: String },
    faceEmbedding: { type: [Number], default: [] },
    guardianName: { type: String },
    guardianPhone: { type: String },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

// Enforce unique roll numbers per class in MongoDB
StudentSchema.index({ classId: 1, rollNumber: 1 }, { unique: true });

// Clear stale HMR cached model if classId was previously registered as ObjectId
const existingStudentModel = mongoose.models.Student;
if (
  existingStudentModel &&
  existingStudentModel.schema.path("classId")?.instance !== "String"
) {
  mongoose.deleteModel("Student");
}

// Export existing or newly compiled Student model
export const Student: Model<IStudent> =
  mongoose.models.Student || mongoose.model<IStudent>("Student", StudentSchema);

export default Student;

