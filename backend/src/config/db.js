import mongoose from 'mongoose';

/**
 * Verifies that the connected MongoDB deployment supports multi-document ACID transactions
 * (i.e., it is a replica set member or mongos router, never a standalone instance).
 */
export async function verifyTransactionSupport(connection = mongoose.connection) {
  const adminDb = connection.db.admin();
  const hello = await adminDb.command({ hello: 1 });

  const isReplicaSet = Boolean(hello.setName);
  const isMongos = hello.msg === 'isdbgrid';

  if (!isReplicaSet && !isMongos) {
    throw new Error(
      'MongoDB deployment does not support multi-document transactions. ' +
        'Connect to MongoDB Atlas or a local MongoDB replica set (e.g., --replSet rs0).'
    );
  }

  return {
    supportsTransactions: true,
    replicaSet: hello.setName || null,
    isPrimary: Boolean(hello.isWritablePrimary),
  };
}

/**
 * Connects Mongoose to MongoDB and verifies replica-set transaction support.
 */
export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Check your environment variables.');
  }

  await mongoose.connect(uri);
  const txInfo = await verifyTransactionSupport(mongoose.connection);
  return { connection: mongoose.connection, txInfo };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
