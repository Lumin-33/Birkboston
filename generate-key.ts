// generate-key.ts
import { randomBytes } from "crypto";

const key = randomBytes(32).toString("hex");
console.log("Clé AES-256 à mettre dans .env :");
console.log("PROXY_ENCRYPTION_KEY=" + key);
