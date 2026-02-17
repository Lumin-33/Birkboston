import fs from 'fs';
import path from 'path';

// Flatten nested objects into dot-notated keys (e.g., tm.alerts.title)
function flatten(obj: any, prefix = ''): Record<string, true> {
  const out: Record<string, true> = {};
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        Object.assign(out, flatten(v, next));
      } else {
        out[next] = true;
      }
    }
  }
  return out;
}

function readJSON(filePath: string): any | null {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (e) {
    return null;
  }
}

function walk(dir: string, fileFilter: (file: string) => boolean, results: string[] = []): string[] {
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const f of list) {
    const p = path.join(dir, f);
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      // Skip noisy or irrelevant folders
      if (f === 'node_modules' || f === '.next' || f === '.git' || f === 'logs' || f === '_main-deploy') continue;
      walk(p, fileFilter, results);
    } else {
      if (fileFilter(p)) results.push(p);
    }
  }
  return results;
}

// Extract translation keys from a file's source using heuristics
function extractKeysFromSource(src: string): { usedFull: Set<string> } {
  const usedFull = new Set<string>();

  // Map variable name -> namespace (e.g., const t = useTranslations('tm.cart'))
  const varToNs = new Map<string, string>();

  // 1) useTranslations("namespace") variable capture
  // e.g., const t = useTranslations('tm'); const tCart = useTranslations("tm.cart");
  const useTVarRe = /(const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*useTranslations\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = useTVarRe.exec(src))) {
    const varName = m[2];
    const ns = m[3];
    varToNs.set(varName, ns);
  }

  // 2) getTranslations({ namespace: 'ns' }) variable capture
  // e.g., const t = await getTranslations({ locale, namespace: 'tm.checkout.return' });
  const getTVarRe = /(const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:await\s*)?getTranslations\(\s*\{[^}]*namespace\s*:\s*['"]([^'"]+)['"][^}]*\}\s*\)/g;
  while ((m = getTVarRe.exec(src))) {
    const varName = m[2];
    const ns = m[3];
    varToNs.set(varName, ns);
  }

  // 3) For each captured var, collect calls varName('key')
  for (const [varName, ns] of varToNs.entries()) {
    const callRe = new RegExp(`\\b${varName}\\(\\s*['\"]([^'\"]+)['\"]`, 'g');
    let cm: RegExpExecArray | null;
    while ((cm = callRe.exec(src))) {
      const key = cm[1];
      // if key already absolute (tm.*), keep as-is; else prefix with namespace
      const full = key.startsWith('tm.') || key.startsWith('assuranceAnnulation.') || key.startsWith('error.')
        ? key
        : `${ns}.${key}`;
      usedFull.add(full);
    }
  }

  return { usedFull };
}

function main() {
  const root = process.cwd();
  const messagesDir = path.join(root, 'messages');
  const locales = ['en', 'fr', 'es'];

  const localeMaps: Record<string, Record<string, true>> = {};

  for (const loc of locales) {
    const file = path.join(messagesDir, `${loc}.json`);
    const data = readJSON(file);
    if (!data) {
      console.error(`Missing or invalid ${file}`);
      process.exitCode = 1;
      return;
    }
    localeMaps[loc] = flatten(data);
  }

  const codeFiles = walk(root, (file) => /\.(ts|tsx|js|jsx)$/.test(file) && !file.includes('messages\\') && !file.includes('messages/'));

  const usedFullGlobal = new Set<string>();

  for (const file of codeFiles) {
    const src = fs.readFileSync(file, 'utf8');
    const { usedFull } = extractKeysFromSource(src);
    usedFull.forEach((k) => usedFullGlobal.add(k));
  }

  // Used keys detected from explicit translation variables
  const usedFull = usedFullGlobal;

  // Now compare to locales
  const missing: Record<string, string[]> = { en: [], fr: [], es: [] };
  const hasKey = (loc: string, key: string) => !!localeMaps[loc][key];

  for (const key of usedFull) {
    for (const loc of locales) {
      if (!hasKey(loc, key)) missing[loc].push(key);
    }
  }

  // Sort and unique
  for (const loc of locales) {
    const arr = Array.from(new Set(missing[loc])).sort();
    missing[loc] = arr;
  }

  const totalMissing = locales.reduce((sum, loc) => sum + missing[loc].length, 0);

  console.log('i18n check: Used keys vs messages/*.json');
  console.log(`Scanned files: ${codeFiles.length}`);
  console.log(`Detected used keys: ${usedFull.size}`);

  for (const loc of locales) {
    console.log(`\nMissing in ${loc}.json (${missing[loc].length}):`);
    if (missing[loc].length) {
      for (const k of missing[loc]) console.log(`  - ${k}`);
    } else {
      console.log('  None ✅');
    }
  }

  if (totalMissing > 0) {
    process.exitCode = 2;
  }
}

main();
