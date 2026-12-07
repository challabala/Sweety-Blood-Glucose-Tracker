const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/prisma');

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`Sweety API server listening on port ${env.port}`);
});

server.on('error', (error) => {
  console.error('Sweety API server failed to start:', error.code || 'unknown error');
  process.exitCode = 1;
});

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received; closing the Sweety API server.`);

  server.close(async (error) => {
    if (error) {
      console.error('Sweety API server shutdown failed:', error.code || 'unknown error');
      process.exitCode = 1;
    }

    try {
      await prisma.$disconnect();
    } catch {
      console.error('Prisma could not disconnect cleanly during shutdown.');
      process.exitCode = 1;
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
