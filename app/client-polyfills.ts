"use client";

// Polyfill minimal pour libs qui lisent `process` dans le navigateur
if (typeof globalThis !== "undefined" && !(globalThis as any).process) {
  (globalThis as any).process = { env: {} } as any;
}
