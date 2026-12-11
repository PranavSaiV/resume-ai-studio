import { PrismaClient } from '@prisma/client';
import type { NextApiResponse } from 'next';

const prismaClientSingleton = () => {
  return new PrismaClient();
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

const DB_CONNECTION_ERROR_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1003', 'P1017']);

/** Ensure DATABASE_URL is set before querying Prisma, returning a 500 JSON error if missing. */
export function ensureDatabaseConfigured(res: NextApiResponse): boolean {
  if (!process.env.DATABASE_URL) {
    res.status(500).json({
      error: 'Database is not configured. Set the DATABASE_URL environment variable.',
    });
    return false;
  }
  return true;
}

/** Map Prisma and runtime errors to consistent JSON responses without leaking credentials. */
export function handleDbError(
  res: NextApiResponse,
  err: unknown,
  fallbackMessage = 'Internal server error'
): void {
  console.error('[api/db]', err);

  const errObj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : {};
  const code = typeof errObj.code === 'string' ? errObj.code : '';
  const name = typeof errObj.name === 'string' ? errObj.name : '';
  const message = err instanceof Error ? err.message : '';

  if (code === 'P2002') {
    res.status(400).json({ error: 'Email already in use' });
    return;
  }

  if (code === 'P2021') {
    res.status(500).json({
      error: 'Database tables are missing. Run "npx prisma db push" against your database.',
    });
    return;
  }

  if (
    name === 'PrismaClientInitializationError' ||
    DB_CONNECTION_ERROR_CODES.has(code) ||
    /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|Can't reach database server/i.test(message)
  ) {
    res.status(500).json({
      error: 'Unable to connect to the database. Verify DATABASE_URL and database availability.',
    });
    return;
  }

  res.status(500).json({ error: message || fallbackMessage });
}
