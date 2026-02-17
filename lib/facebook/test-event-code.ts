// lib/facebook/test-event-code.ts

export const getTestEventCode = (): string | undefined => {
  // Next.js : process.env marche aussi bien côté client que server (cf. .env.local/.env)
  return process.env.NEXT_PUBLIC_FB_TEST_EVENT_CODE || process.env.FB_TEST_EVENT_CODE;
};
