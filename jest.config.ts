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

// sanitize-html depends on htmlparser2 12, which ships only ES modules. Let the
// SWC transformer compile that one package tree; everything else in
// node_modules keeps next/jest's ignore patterns.
const ESM_PACKAGES = '(?!.*/node_modules/sanitize-html/)';

export default async function jestConfig(): Promise<Config> {
  const resolved = await createJestConfig(config)();
  const [nodeModulesPattern, ...rest] = resolved.transformIgnorePatterns ?? [];
  return {
    ...resolved,
    transformIgnorePatterns: nodeModulesPattern ? [`^${ESM_PACKAGES}.*${nodeModulesPattern}`, ...rest] : rest,
  };
}
