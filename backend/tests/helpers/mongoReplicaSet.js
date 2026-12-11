import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

function resolveMongodExecutable() {
  if (process.env.MONGOD_PATH && fs.existsSync(process.env.MONGOD_PATH)) {
    return process.env.MONGOD_PATH;
  }

  const windowsDefault = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
  if (process.platform === 'win32' && fs.existsSync(windowsDefault)) {
    return windowsDefault;
  }

  return 'mongod';
}

async function waitForPortOrHello(uri, timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    const client = new MongoClient(uri, {
      directConnection: true,
      serverSelectionTimeoutMS: 1000,
      connectTimeoutMS: 1000,
    });
    try {
      await client.connect();
      const hello = await client.db('admin').command({ hello: 1 });
      await client.close();
      return hello;
    } catch (err) {
      lastError = err;
      try {
        await client.close();
      } catch {
        // ignore close error
      }
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  throw new Error(`Timed out waiting for MongoDB at ${uri}: ${lastError?.message || 'unknown error'}`);
}

async function ensureReplicaSetPrimary(port, rsName) {
  const directUri = `mongodb://127.0.0.1:${port}/admin`;
  const hello = await waitForPortOrHello(directUri, 25000);

  if (!hello.setName || !hello.isWritablePrimary) {
    const client = new MongoClient(directUri, {
      directConnection: true,
      serverSelectionTimeoutMS: 5000,
    });
    await client.connect();
    try {
      const admin = client.db('admin');
      try {
        await admin.command({ replSetGetStatus: 1 });
      } catch {
        await admin.command({
          replSetInitiate: {
            _id: rsName,
            members: [{ _id: 0, host: `127.0.0.1:${port}` }],
          },
        });
      }

      const deadline = Date.now() + 25000;
      while (Date.now() < deadline) {
        const status = await admin.command({ hello: 1 });
        if (status.setName === rsName && status.isWritablePrimary) {
          return;
        }
        await new Promise((r) => setTimeout(r, 300));
      }
      throw new Error(`Replica set ${rsName} did not elect a writable primary in time`);
    } finally {
      await client.close();
    }
  }
}

export async function startLocalReplicaSet({
  port = 27018,
  rsName = 'rs0',
  dbDirName = '.mongo-dev-data',
  quiet = true,
} = {}) {
  const dbPath = path.join(backendRoot, dbDirName);
  fs.mkdirSync(dbPath, { recursive: true });
  const logPath = path.join(dbPath, 'mongod.log');

  const mongodExe = resolveMongodExecutable();
  const args = [
    '--replSet',
    rsName,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--dbpath',
    dbPath,
    '--logpath',
    logPath,
    '--logappend',
  ];
  if (quiet) {
    args.push('--quiet');
  }

  const child = spawn(mongodExe, args, {
    stdio: 'ignore',
    windowsHide: true,
  });

  const earlyExit = new Promise((_, reject) => {
    child.once('exit', (code) => {
      reject(new Error(`mongod exited early with code ${code}. Check ${logPath}`));
    });
  });

  try {
    await Promise.race([ensureReplicaSetPrimary(port, rsName), earlyExit]);
  } catch (err) {
    if (!child.killed) {
      child.kill();
    }
    throw err;
  }

  return {
    uri: `mongodb://127.0.0.1:${port}/event_ticket_booking?replicaSet=${rsName}`,
    testUri: `mongodb://127.0.0.1:${port}/event_ticket_booking_test?replicaSet=${rsName}`,
    stop: async () => {
      if (child.killed || child.exitCode !== null) {
        return;
      }

      try {
        const client = new MongoClient(`mongodb://127.0.0.1:${port}/admin`, {
          directConnection: true,
          serverSelectionTimeoutMS: 2000,
        });
        await client.connect();
        await client.db('admin').command({ shutdown: 1, force: true }).catch(() => {});
        await client.close().catch(() => {});
      } catch {
        // ignore shutdown command error
      }

      await new Promise((resolve) => {
        if (child.exitCode !== null) {
          resolve();
          return;
        }
        child.once('exit', () => resolve());
        setTimeout(() => {
          if (child.exitCode === null) {
            child.kill('SIGKILL');
          }
          resolve();
        }, 3000);
      });
    },
  };
}
