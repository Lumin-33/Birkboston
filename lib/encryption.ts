const IV_LENGTH = 16;

const hexToArrayBuffer = (hex: string) =>
  new Uint8Array(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))).buffer;

const arrayBufferToHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');

async function getCryptoKey(): Promise<CryptoKey> {
  const envKey = process.env.PROXY_ENCRYPTION_KEY || Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b => b.toString(16).padStart(2, '0')).join('');
  if (envKey.length !== 64) {
    throw new Error("La clé AES doit faire exactement 32 octets (64 caractères hex).");
  }

  const keyBuffer = hexToArrayBuffer(envKey);
  return await crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "AES-CBC" },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encrypt(text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const key = await getCryptoKey();

  const encodedText = new TextEncoder().encode(text);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-CBC", iv },
    key,
    encodedText
  );

  return arrayBufferToHex(iv.buffer) + ":" + arrayBufferToHex(encrypted);
}

export async function decrypt(data: string): Promise<string> {
  const [ivHex, encryptedHex] = data.split(":");
  if (!ivHex || !encryptedHex) {
    throw new Error("Texte chiffré invalide : IV ou message manquant");
  }

  const iv = new Uint8Array(hexToArrayBuffer(ivHex));
  const encrypted = hexToArrayBuffer(encryptedHex);
  const key = await getCryptoKey();

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-CBC", iv },
    key,
    encrypted
  );

  return new TextDecoder().decode(decrypted);
}
