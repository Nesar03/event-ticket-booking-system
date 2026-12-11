import { startLocalReplicaSet } from './mongoReplicaSet.js';

let mongoProcess = null;

export async function setup() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_vitest_suite_only';
  process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
  process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  if (process.env.USE_EXTERNAL_TEST_DB === 'true' && process.env.MONGODB_TEST_URI) {
    return;
  }

  const instance = await startLocalReplicaSet({
    port: 27019,
    rsName: 'rs0',
    dbDirName: '.mongo-test-data',
    quiet: true,
  });

  mongoProcess = instance;
  process.env.MONGODB_TEST_URI = instance.testUri;
  process.env.MONGODB_URI = instance.testUri;
}

export async function teardown() {
  if (mongoProcess) {
    await mongoProcess.stop();
    mongoProcess = null;
  }
}
