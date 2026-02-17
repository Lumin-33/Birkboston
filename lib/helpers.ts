//lib/helpers.ts
import { cookies } from 'next/headers';

export async function getAuthToken(): Promise<string | undefined> {
  const cookieStore = await cookies(); // ✅ await obligatoire
  return cookieStore.get('sb-mvangqurzhlgmsmhyqny-auth-token')?.value;
}