import mongoose from 'mongoose';

import { createContextLogger } from '@/lib/logger';

const logger = createContextLogger('MongoDB');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    'Please define the MONGODB_URI environment variable inside .env.local'
  );
}

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections growing exponentially
 * during API Route usage.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongoose || { conn: null, promise: null };

if (!global.mongoose) {
  global.mongoose = cached;
}

async function connectDB(): Promise<typeof mongoose> {
  // Check if we have a valid cached connection
  if (cached.conn && cached.conn.connection.readyState === 1) {
    logger.debug('Using cached connection');
    return cached.conn;
  }

  // If connection is disconnected, reset cache
  if (cached.conn && cached.conn.connection.readyState !== 1) {
    logger.debug('Cached connection is stale, resetting');
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 1, // Reduced for serverless to avoid maintaining idle connections
      serverSelectionTimeoutMS: 10000, // Increased from 5000 for serverless cold starts
      socketTimeoutMS: 45000,
      family: 4, // Use IPv4, skip trying IPv6
      connectTimeoutMS: 10000, // Add explicit connection timeout
    };

    logger.debug('Creating new connection');
    cached.promise = mongoose.connect(MONGODB_URI as string, opts)
      .then(async (mongooseInstance) => {
        logger.debug('Connection established successfully');

        // Wait for the connection to be fully ready for writes
        // This is critical for serverless environments
        await new Promise<void>((resolve) => {
          if (mongooseInstance.connection.readyState === 1) {
            resolve();
          } else {
            mongooseInstance.connection.once('open', () => {
              logger.debug('Connection is now open and ready for writes');
              resolve();
            });
          }
        });

        return mongooseInstance;
      })
      .catch((err) => {
        logger.error('Failed to connect:', err);
        cached.promise = null;
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
    logger.debug('Connection ready, state:', cached.conn.connection.readyState);
  } catch (e) {
    logger.error('Connection failed:', e);
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default connectDB;
