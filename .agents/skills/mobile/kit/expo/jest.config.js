/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/tests'],
  // A cold run transforms React Native's modules the first time a test touches them, which can take seconds.
  testTimeout: 30_000,
  moduleNameMapper: {
    // The Thmanyah files are licensed and never committed; tests only need a module in their place.
    'assets/fonts/thmanyah/.+\.otf$': '<rootDir>/tests/stubs/font.js',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
