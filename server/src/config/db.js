import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;
let connectionMode = 'unconnected';

export async function connectDatabase() {
  const configuredUri = process.env.MONGODB_URI?.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 5000,
    });
    connectionMode = 'external-mongodb';
    return { uri: configuredUri, mode: connectionMode };
  }

  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'sdg_project_portal' },
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  connectionMode = 'embedded-mongodb';
  return { uri, mode: connectionMode };
}

export function getDatabaseMode() {
  return connectionMode;
}

export async function closeDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
