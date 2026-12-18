import mongoose from "mongoose";

/**
 * Serverless-safe Mongoose connection cache.
 *
 * Vercel API routes run in serverless functions that can be invoked many times.
 * Storing the connection promise on `globalThis` ensures warm invocations reuse
 * the same MongoDB Atlas connection instead of hitting Atlas connection limits.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis._mongooseCache ?? {
  conn: null,
  promise: null,
};
globalThis._mongooseCache = cached;

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI environment variable is not set. Add it to .env.local and Vercel Project Settings."
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
      })
      .catch((err) => {
        // Reset cached promise on failure so the next request can retry
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
