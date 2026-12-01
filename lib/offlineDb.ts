/**
 * ============================================================================
 * OFFLINE INDEXEDDB DATABASE SCHEMA (lib/offlineDb.ts)
 * Wraps the browser's IndexedDB using Dexie.js so RuralAttend can store large
 * student rosters, 128-D face vectors, and attendance queues without internet.
 * ============================================================================
 */
import Dexie, { type EntityTable } from "dexie";

// Student profile stored locally, including optional base64 photo and 128-D face vector
export interface OfflineStudent {
  id: string;
  name: string;
  rollNumber: string;
  classId: string;
  section: string;
  faceEmbedding?: number[];
  facePhotoUrl?: string;
  guardianName?: string;
  guardianPhone?: string;
}

// School class / section metadata with cached studentCount
export interface OfflineClass {
  id: string;
  name: string;
  grade: string;
  section: string;
  studentCount?: number;
}

// Faculty account stored locally for offline login (supports bcrypt hash or 4-digit PIN)
export interface OfflineTeacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  assignedClass: string;
  status: "active" | "on-leave";
  passwordHash?: string;
  pin?: string;
}

// General user account (primarily Administrator) for offline authentication
export interface OfflineUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "teacher";
  passwordHash: string;
  phone?: string;
  assignedClass?: string;
  createdAt?: number;
  updatedAt?: number;
}

// Per-student attendance entry nested inside an OfflineAttendanceRecord session
export interface AttendanceStudentItem {
  studentId: string;
  studentName: string;
  rollNumber: string;
  photoUrl?: string;
  status: "present" | "absent" | "late";
  confidence?: number;
  faceBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  verified: boolean;
}

// Complete classroom attendance session queued in IndexedDB until synced with MongoDB
export interface OfflineAttendanceRecord {
  id?: number;
  sessionId: string;
  classId: string;
  className: string;
  section: string;
  date: string;
  photoDataUrl?: string;
  records: AttendanceStudentItem[];
  totalPresent: number;
  totalAbsent: number;
  takenBy: string;
  synced: boolean;
  createdAt: number;
  syncedAt?: number;
}

// Dexie database subclass defining 5 indexed object stores and schema version upgrades
export class RuralOfflineDatabase extends Dexie {
  students!: EntityTable<OfflineStudent, "id">;
  classes!: EntityTable<OfflineClass, "id">;
  teachers!: EntityTable<OfflineTeacher, "id">;
  attendanceQueue!: EntityTable<OfflineAttendanceRecord, "id">;
  users!: EntityTable<OfflineUser, "id">;

  constructor() {
    super("RuralAttendanceDB");
    // Version 1: Initial tables for students, classes, and offline attendance queue
    this.version(1).stores({
      students: "id, classId, rollNumber, name",
      classes: "id, name, grade",
      attendanceQueue: "++id, sessionId, classId, date, synced, createdAt",
    });
    // Version 2: Added teachers roster store
    this.version(2).stores({
      teachers: "id, name, assignedClass",
    });
    // Version 3: Indexed teacher emails and added users store for offline admin login
    this.version(3).stores({
      teachers: "id, email, name, assignedClass",
      users: "id, email, role",
    });
  }
}

// Singleton database instance imported by all client pages and services
export const offlineDb = new RuralOfflineDatabase();
