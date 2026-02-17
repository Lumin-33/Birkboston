// scripts/patch-slug-pages.ts
import fs from 'fs';
import path from 'path';
import glob from 'fast-glob';

const rootDir = path.join(process.cwd(), 'app/[locale]');

console.log('🔍 Scanning for [slug] pages...\n');

const slugPages = glob.sync('**/[slug]/page.tsx', {
  cwd: rootDir,
  absolute: true
});

slugPages.forEach((filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // 🔁 1. Corriger le nom de fonction async function [slug]Page() => valid
  content = content.replace(
    /export default async function \[slug\]Page/g,
    () => {
      modified = true;
      const name = path.basename(path.dirname(filePath));
      return `export default async function ${capitalize(name)}Page`;
    }
  );

  // 🔁 2. Supprimer les erreurs de type double ;>
  content = content.replace(/};>;/g, () => {
    modified = true;
    return '};';
  });

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`🛠️  Patched: ${filePath}`);
  } else {
    console.log(`✅ Already correct: ${filePath}`);
  }
});

console.log('\n✅ Slug patch complete');

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
