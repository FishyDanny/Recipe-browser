import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
  dir: './',
});

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // These are regexes, and Jest pastes <rootDir> into them unescaped. The
  // folder name has brackets, so "(Family Recipe App)" became a regex group and
  // never matched: Jest then ran the Playwright specs in e2e/. Root-relative
  // segments avoid the folder name altogether.
  testPathIgnorePatterns: [
    '/e2e/',
    '/node_modules/',
    '/\\.next/',
    '/\\.artifacts/',
  ],
  modulePathIgnorePatterns: [
    '/\\.next/',
    '/\\.artifacts/',
  ],
  watchPathIgnorePatterns: [
    '/\\.next/',
    '/\\.artifacts/',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};

export default createJestConfig(config);
