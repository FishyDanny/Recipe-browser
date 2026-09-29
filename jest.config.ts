import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
  dir: './',
});

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: [
    '<rootDir>/e2e/',
    '<rootDir>/node_modules/',
    '<rootDir>/.next/',
    '<rootDir>/.artifacts/',
  ],
  modulePathIgnorePatterns: [
    '<rootDir>/.next/',
    '<rootDir>/.artifacts/',
  ],
  watchPathIgnorePatterns: [
    '<rootDir>/.next/',
    '<rootDir>/.artifacts/',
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
