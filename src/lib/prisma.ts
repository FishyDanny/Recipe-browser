import { PrismaClient } from '@prisma/client';

function normalizeEnvUrl(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  const hasDoubleQuotes =
    trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2;
  const hasSingleQuotes =
    trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2;

  if (hasDoubleQuotes || hasSingleQuotes) {
    return trimmed.slice(1, -1).trim();
  }

  return trimmed;
}

function isPostgresUrl(value: string | undefined) {
  if (!value) {
    return false;
  }

  return (
    value.startsWith('postgresql://') ||
    value.startsWith('postgres://') ||
    value.startsWith('prisma://')
  );
}

function resolveDatabaseUrl() {
  const candidates = [
    normalizeEnvUrl(process.env.DATABASE_URL),
    normalizeEnvUrl(process.env.POSTGRES_PRISMA_URL),
    normalizeEnvUrl(process.env.POSTGRES_URL),
    normalizeEnvUrl(process.env.POSTGRES_URL_NON_POOLING),
  ];

  const validCandidate = candidates.find((candidate) => isPostgresUrl(candidate));

  if (!validCandidate) {
    return;
  }

  process.env.DATABASE_URL = validCandidate;
}

function resolveDirectUrl() {
  const candidates = [
    normalizeEnvUrl(process.env.DIRECT_URL),
    normalizeEnvUrl(process.env.POSTGRES_URL_NON_POOLING),
    normalizeEnvUrl(process.env.POSTGRES_URL),
    normalizeEnvUrl(process.env.DATABASE_URL),
    normalizeEnvUrl(process.env.POSTGRES_PRISMA_URL),
  ];

  const validCandidate = candidates.find((candidate) => isPostgresUrl(candidate));

  if (!validCandidate) {
    return;
  }

  process.env.DIRECT_URL = validCandidate;
}

resolveDatabaseUrl();
resolveDirectUrl();

const prismaClientSingleton = () => {
  return new PrismaClient();
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

export const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}
