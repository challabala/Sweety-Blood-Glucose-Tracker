const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

dotenv.config();

const prisma = new PrismaClient();

const DEMO_USER = Object.freeze({
  name: 'Sweety Demo User',
  email: 'demo@sweety.com',
  password: 'SweetyDemo@123',
});

const ALL_SLOTS = [
  'MORNING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

function toUtcCalendarDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

function buildSampleReadings(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const readings = [];

  function addDay(dateYear, dateMonth, dateDay, values) {
    for (const [slot, value] of Object.entries(values)) {
      readings.push({
        date: toUtcCalendarDate(dateYear, dateMonth, dateDay),
        slot,
        value,
      });
    }
  }

  // Today's three readings leave one available slot for a live walkthrough.
  addDay(year, month, day, {
    MORNING: 94,
    AFTER_BREAKFAST: 128,
    AFTER_LUNCH: 138,
  });

  // Current-month history varies by the current date and never creates future readings.
  if (day > 1) {
    addDay(year, month, 1, { MORNING: 91, AFTER_DINNER: 132 });
  }
  if (day > 3) {
    addDay(year, month, day - 2, { MORNING: 98, AFTER_LUNCH: 144 });
  }
  if (day > 2) {
    addDay(year, month, day - 1, { MORNING: 102, AFTER_LUNCH: 137 });
  }
  if (day > 7) {
    addDay(year, month, day - 5, { AFTER_BREAKFAST: 126, AFTER_DINNER: 139 });
  }
  if (day > 10) {
    addDay(year, month, day - 9, { MORNING: 89, AFTER_BREAKFAST: 123 });
  }

  // Twenty-four previous-month readings ensure history has multiple pages.
  // Alternate full and partial days so the chart demonstrates missing slots.
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const previousDays = [2, 5, 8, 11, 14, 17, 20, 23];

  previousDays.forEach((previousDay, index) => {
    if (index % 2 === 0) {
      addDay(previousYear, previousMonth, previousDay, {
        MORNING: 88 + index,
        AFTER_BREAKFAST: 120 + index,
        AFTER_LUNCH: 136 + index,
        AFTER_DINNER: 128 + index,
      });
    } else {
      addDay(previousYear, previousMonth, previousDay, {
        MORNING: 90 + index,
        AFTER_LUNCH: 142 + index,
      });
    }
  });

  return readings;
}

async function getOrCreateDemoUser(prismaClient) {
  const existingUser = await prismaClient.user.findUnique({
    where: { email: DEMO_USER.email },
    select: { id: true, name: true, email: true, password: true },
  });

  if (existingUser) {
    const isDemoAccount =
      existingUser.name === DEMO_USER.name &&
      (await bcrypt.compare(DEMO_USER.password, existingUser.password));

    if (!isDemoAccount) {
      throw new Error(
        'The demo email is already used by a different account. The seed script left it unchanged.'
      );
    }

    return existingUser;
  }

  const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);
  return prismaClient.user.create({
    data: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: hashedPassword,
    },
    select: { id: true, name: true, email: true },
  });
}

async function seedDatabase(prismaClient = prisma, now = new Date()) {
  const user = await getOrCreateDemoUser(prismaClient);
  const sampleReadings = buildSampleReadings(now);

  for (const reading of sampleReadings) {
    await prismaClient.reading.upsert({
      where: {
        userId_readingDate_slot: {
          userId: user.id,
          readingDate: reading.date,
          slot: reading.slot,
        },
      },
      update: { value: reading.value },
      create: {
        userId: user.id,
        readingDate: reading.date,
        slot: reading.slot,
        value: reading.value,
      },
    });
  }

  console.log(
    `Seeded public demo account ${user.email} with ${sampleReadings.length} sample readings.`
  );
  return { user, sampleReadings };
}

if (require.main === module) {
  seedDatabase()
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = {
  ALL_SLOTS,
  DEMO_USER,
  buildSampleReadings,
  getOrCreateDemoUser,
  seedDatabase,
};
