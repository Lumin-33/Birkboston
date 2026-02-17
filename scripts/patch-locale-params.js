const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, '..', 'app');
const targetPattern = /export\s+default\s+(async\s+)?function\s+\w+\s*\(\s*{?\s*params\s*}?\s*:\s*{?\s*params\s*:\s*{?\s*locale\s*:\s*string\s*}?;?\s*}\s*\)/;

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filepath = path.join(dir, file);
    const stat = fs.statSync(filepath);

    if (stat.isDirectory()) {
      walkDir(filepath);
    } else if (file === 'page.tsx') {
      patchFile(filepath);
    }
  }
}

function patchFile(filePath) {
  const code = fs.readFileSync(filePath, 'utf8');
  if (!targetPattern.test(code)) return;

  const updatedCode = code
    .replace(
      targetPattern,
      (match) =>
        match.replace(
          /{?\s*params\s*:\s*{?\s*locale\s*:\s*string\s*}?;?\s*}/,
          'params: Promise<{ locale: string }>'
        )
    )
    .replace(/const\s+{\s*locale\s*}\s*=\s*params;/, '')
    .replace(
      /export\s+default\s+async\s+function\s+\w+\s*\([^)]*\)\s*{([\s\S]*?)}/,
      (match, body) => {
        if (!body.includes('const { locale } = await params')) {
          return match.replace(
            body,
            `\n  const { locale } = await params;\n${body.trim()}`
          );
        }
        return match;
      }
    );

  fs.writeFileSync(filePath, updatedCode, 'utf8');
  console.log(`✅ Patched: ${filePath}`);
}

console.log('🔧 Scanning and patching page.tsx files...\n');
walkDir(baseDir);
console.log('\n🎉 Patch completed.');
