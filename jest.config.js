// jest.config.js
export default {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/__tests__'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/client/src/$1',
    '^@lib/(.*)$': '<rootDir>/client/src/lib/$1',
    '^@components/(.*)$': '<rootDir>/client/src/components/$1',
    '^@contexts/(.*)$': '<rootDir>/client/src/contexts/$1',
    '^@hooks/(.*)$': '<rootDir>/client/src/hooks/$1',
    '^@utils/(.*)$': '<rootDir>/client/src/utils/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/__tests__/setupTests.js'],
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
};