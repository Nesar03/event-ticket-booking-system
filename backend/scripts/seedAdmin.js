import path from 'node:path';
import { fileURLToPath } from 'node:url';
import User from '../src/models/User.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';

export async function seedAdmin({ name, email, password } = {}) {
  const adminName = (name || process.env.ADMIN_NAME || '').trim();
  const adminEmail = (email || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = password || process.env.ADMIN_PASSWORD || '';

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD environment variables are required to seed an admin.'
    );
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    if (existing.role !== 'ADMIN') {
      existing.role = 'ADMIN';
      await existing.save();
    }
    return existing;
  }

  return User.create({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'ADMIN',
  });
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  connectDatabase(env.mongodbUri)
    .then(() => seedAdmin())
    .then((admin) => {
      console.log(`Admin user ready: ${admin.email} (role=${admin.role})`);
    })
    .catch((err) => {
      console.error('Failed to seed admin:', err.message);
      process.exitCode = 1;
    })
    .finally(() => disconnectDatabase());
}
