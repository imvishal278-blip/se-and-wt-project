import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mongoTempRoot = path.resolve(__dirname, '../../.mongo-tmp');

let memoryServer = null;
let tempDbPath = null;
let connectionMode = 'unconnected';

export async function connectDatabase() {
  const configuredUri = (process.env.MONGODB_URI || process.env.MONGO_URL)?.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 5000,
    });
    connectionMode = 'external-mongodb';
    return { uri: configuredUri, mode: connectionMode };
  }

  fs.mkdirSync(mongoTempRoot, { recursive: true });
  tempDbPath = fs.mkdtempSync(path.join(mongoTempRoot, 'run-'));

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'sdg_project_portal',
      dbPath: tempDbPath,
    },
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
  if (tempDbPath) {
    fs.rmSync(tempDbPath, { recursive: true, force: true });
    tempDbPath = null;
  }
}
