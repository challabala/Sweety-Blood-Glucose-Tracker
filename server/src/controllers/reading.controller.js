const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const {
  DAILY_READING_LIMIT,
  DAILY_LIMIT_ERROR,
  formatReadingDate,
  parseCalendarDate,
  validateReadingInput,
  getDuplicateSlotMessage,
  isValidUuid,
} = require('../validators/reading.validator');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function serializeReading(reading) {
  return {
    id: reading.id,
    userId: reading.userId,
    readingDate: formatReadingDate(reading.readingDate),
    slot: reading.slot,
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

async function runSerializableTransaction(callback) {
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await prisma.$transaction(callback, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (err) {
      // Retry once on PostgreSQL serialization failure (P2034)
      if (err.code === 'P2034' && attempt < maxAttempts) {
        continue;
      }
      throw err;
    }
  }
}

function mapPrismaReadingError(err, slot) {
  if (err.code === 'P2002') {
    return createHttpError(409, getDuplicateSlotMessage(slot));
  }
  if (err.code === 'P2034') {
    return createHttpError(
      409,
      'Concurrent update detected. Please retry your request.'
    );
  }
  return err;
}

async function validateDailyAndSlotConstraints(
  tx,
  { userId, readingDate, slot, excludeReadingId = null }
) {
  const dateCountWhere = {
    userId,
    readingDate,
    ...(excludeReadingId ? { id: { not: excludeReadingId } } : {}),
  };

  const countForDate = await tx.reading.count({ where: dateCountWhere });
  if (countForDate >= DAILY_READING_LIMIT) {
    throw createHttpError(400, DAILY_LIMIT_ERROR);
  }

  const existingSlot = await tx.reading.findFirst({
    where: {
      userId,
      readingDate,
      slot,
      ...(excludeReadingId ? { id: { not: excludeReadingId } } : {}),
    },
    select: { id: true },
  });

  if (existingSlot) {
    throw createHttpError(409, getDuplicateSlotMessage(slot));
  }
}

async function createReading(req, res, next) {
  try {
    const validation = validateReadingInput(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const { readingDate, slot, value } = validation.data;
    const userId = req.user.id;

    let created;
    try {
      created = await runSerializableTransaction(async (tx) => {
        await validateDailyAndSlotConstraints(tx, {
          userId,
          readingDate,
          slot,
        });

        return tx.reading.create({
          data: {
            userId,
            readingDate,
            slot,
            value,
          },
        });
      });
    } catch (err) {
      throw mapPrismaReadingError(err, slot);
    }

    return res.status(201).json({
      message: 'Reading created successfully',
      reading: serializeReading(created),
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadings(req, res, next) {
  try {
    const userId = req.user.id;
    const where = { userId };

    const parsePositiveInteger = (rawValue, defaultValue, name, maximum) => {
      if (rawValue === undefined) return { value: defaultValue };
      if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
        return { error: `${name} must be a positive integer.` };
      }
      const value = Number(rawValue);
      if (!Number.isSafeInteger(value) || value < 1) {
        return { error: `${name} must be a positive integer.` };
      }
      if (maximum && value > maximum) {
        return { error: `${name} cannot exceed ${maximum}.` };
      }
      return { value };
    };

    const pageResult = parsePositiveInteger(req.query.page, 1, 'Page');
    const limitResult = parsePositiveInteger(req.query.limit, 20, 'Limit', 100);
    if (pageResult.error || limitResult.error) {
      return res.status(400).json({ error: pageResult.error || limitResult.error });
    }
    const { value: page } = pageResult;
    const { value: limit } = limitResult;

    if (req.query.date !== undefined) {
      const parsedDate = parseCalendarDate(req.query.date, {
        allowFuture: true,
      });
      if (parsedDate.error) {
        return res.status(400).json({ error: parsedDate.error });
      }
      where.readingDate = parsedDate.dateObject;
    }

    const [readings, totalItems] = await Promise.all([
      prisma.reading.findMany({
        where,
        orderBy: [{ readingDate: 'desc' }, { slot: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.reading.count({ where }),
    ]);
    const totalPages = Math.ceil(totalItems / limit);
    const serializedReadings = readings.map(serializeReading);

    return res.status(200).json({
      success: true,
      data: serializedReadings,
      readings: serializedReadings,
      pagination: {
        currentPage: page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && totalPages > 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadingById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const reading = await prisma.reading.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
    });

    if (!reading) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(200).json({
      reading: serializeReading(reading),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const validation = validateReadingInput(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const { readingDate, slot, value } = validation.data;
    const userId = req.user.id;

    let updated;
    try {
      updated = await runSerializableTransaction(async (tx) => {
        const existing = await tx.reading.findFirst({
          where: { id, userId },
        });

        if (!existing) {
          throw createHttpError(404, 'Reading not found.');
        }

        await validateDailyAndSlotConstraints(tx, {
          userId,
          readingDate,
          slot,
          excludeReadingId: id,
        });

        return tx.reading.update({
          where: { id },
          data: {
            readingDate,
            slot,
            value,
          },
        });
      });
    } catch (err) {
      throw mapPrismaReadingError(err, slot);
    }

    return res.status(200).json({
      message: 'Reading updated successfully',
      reading: serializeReading(updated),
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const existing = await prisma.reading.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    await prisma.reading.delete({
      where: { id },
    });

    return res.status(200).json({
      message: 'Reading deleted successfully',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
