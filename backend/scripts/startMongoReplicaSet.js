import { startLocalReplicaSet } from '../tests/helpers/mongoReplicaSet.js';

async function main() {
  const port = Number(process.env.MONGO_RS_PORT) || 27018;
  console.log(`Starting persistent local MongoDB replica set (rs0) on 127.0.0.1:${port}...`);

  const instance = await startLocalReplicaSet({
    port,
    rsName: 'rs0',
    dbDirName: '.mongo-dev-data',
    quiet: true,
  });

  console.log('MongoDB replica set is ready!');
  console.log(`Connection URI: ${instance.uri}`);
  console.log('Press Ctrl+C to stop.');

  const shutdown = async () => {
    console.log('\nStopping MongoDB replica set...');
    await instance.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start MongoDB replica set:', err.message);
  process.exit(1);
});
