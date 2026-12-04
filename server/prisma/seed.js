const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

dotenv.config();

const prisma = new PrismaClient();

const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@sweety.app',
  password: 'DemoPassword123',
};

function toUtcCalendarDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

function buildSampleReadings() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1..12
  const day = now.getDate();

  const readings = [
    // Today's readings (3 of 4 slots filled, leaving AFTER_DINNER available for live demos)
    { date: toUtcCalendarDate(year, month, day), slot: 'MORNING', value: 94 },
    { date: toUtcCalendarDate(year, month, day), slot: 'AFTER_BREAKFAST', value: 128 },
    { date: toUtcCalendarDate(year, month, day), slot: 'AFTER_LUNCH', value: 138 },
  ];

  // Earlier in the current month for Month-to-Date variety
  if (day > 1) {
    readings.push(
      { date: toUtcCalendarDate(year, month, 1), slot: 'MORNING', value: 91 },
      { date: toUtcCalendarDate(year, month, 1), slot: 'AFTER_DINNER', value: 132 }
    );
  }
  if (day > 3) {
    const midDay = day - 2;
    readings.push(
      { date: toUtcCalendarDate(year, month, midDay), slot: 'MORNING', value: 98 },
      { date: toUtcCalendarDate(year, month, midDay), slot: 'AFTER_LUNCH', value: 144 }
    );
  }

  // Previous calendar month (handles January -> previous year December transition)
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  readings.push(
    { date: toUtcCalendarDate(prevYear, prevMonth, 4), slot: 'MORNING', value: 89 },
    { date: toUtcCalendarDate(prevYear, prevMonth, 4), slot: 'AFTER_BREAKFAST', value: 122 },
    { date: toUtcCalendarDate(prevYear, prevMonth, 14), slot: 'MORNING', value: 96 },
    { date: toUtcCalendarDate(prevYear, prevMonth, 14), slot: 'AFTER_LUNCH', value: 148 },
    { date: toUtcCalendarDate(prevYear, prevMonth, 14), slot: 'AFTER_DINNER', value: 134 },
    { date: toUtcCalendarDate(prevYear, prevMonth, 22), slot: 'MORNING', value: 92 },
    { date: toUtcCalendarDate(prevYear, prevMonth, 22), slot: 'AFTER_LUNCH', value: 139 }
  );

  return readings;
}

async function main() {
  const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: {
      name: DEMO_USER.name,
      password: hashedPassword,
    },
    create: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  const sampleReadings = buildSampleReadings();

  for (const item of sampleReadings) {
    await prisma.reading.upsert({
      where: {
        userId_readingDate_slot: {
          userId: user.id,
          readingDate: item.date,
          slot: item.slot,
        },
      },
      update: {
        value: item.value,
      },
      create: {
        userId: user.id,
        readingDate: item.date,
        slot: item.slot,
        value: item.value,
      },
    });
  }

  console.log(
    `Seeded demo user (${user.email}) with ${sampleReadings.length} sample readings.`
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
