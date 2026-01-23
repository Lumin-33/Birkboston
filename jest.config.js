module.exports = {
  testEnvironment: 'jsdom',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transform: {
    '^.+\\.(ts|tsx)$': 'ts-jest'
  },
  testMatch: ['**/test/**/*.test.(ts|tsx|js|jsx)'],
  moduleNameMapper: {
    '^@components/(.*)$': '<rootDir>/section/$1',
    '^@layout/(.*)$': '<rootDir>/layout/$1',
    '^@utils/(.*)$': '<rootDir>/utils/$1'
  }
};
