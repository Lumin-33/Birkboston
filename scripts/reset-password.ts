import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const [userId, newPassword] = process.argv.slice(2);

if (!userId || !newPassword) {
  console.error("❌ Usage : ts-node reset-password.ts <USER_ID> <NEW_PASSWORD>");
  process.exit(1);
}

async function main() {
  const { data, error } = await supabase.auth.admin.updateUserById(userId, {
    password: newPassword,
  });

  if (error) {
    console.error("❌ Échec du reset password :", error.message);
  } else {
    console.log("✅ Mot de passe mis à jour !");
  }
}

main();