/**
 * ============================================================================
 * MONGODB CONNECTION MANAGER (lib/db.ts)
 * Manages a singleton Mongoose connection across Next.js hot-reloads and
 * Vercel serverless function invocations so we do not exhaust DB connections.
 * ============================================================================
 */

// Import Mongoose ODM to connect and interact with MongoDB Atlas / local MongoDB
import mongoose from "mongoose";

// Read the connection string from environment variables (.env.local or Vercel),
// falling back to a local MongoDB instance during local development if unset.
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/rural-attendance";

// TypeScript interface describing the cached connection object stored on globalThis
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Extend the Node.js global namespace so TypeScript recognizes global.mongooseCache
declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

// Reuse any existing global cache on hot-reload, or initialize an empty cache
let cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Establishes or reuses a cached MongoDB connection.
 * Called at the start of every API route handler before running database queries.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  // Paragraph 1: Return immediately if an active connection is already cached
  if (cached.conn) {
    return cached.conn;
  }

  // Paragraph 2: If no connection attempt is currently in progress, start one
  if (!cached.promise) {
    const opts = {
      bufferCommands: false, // Fail fast if DB is unreachable instead of hanging requests
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  // Paragraph 3: Await the shared connection promise; reset it if connection fails so future requests can retry
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default connectToDatabase;

