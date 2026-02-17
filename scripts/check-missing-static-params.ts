import { promises as fs } from 'fs';
import path from 'path';

const APP_DIR = './app/[locale]';
const TARGET_FILE = 'page.tsx';
const CLIENT_DIRECTIVE = '"use client"';

async function hasGenerateStaticParams(dir: string): Promise<boolean> {
  const layoutPath = path.join(dir, 'layout.tsx');

  try {
    const layoutContent = await fs.readFile(layoutPath, 'utf8');
    return layoutContent.includes('generateStaticParams');
  } catch {
    return false;
  }
}

async function scanDirectory(dir: string) {
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await scanDirectory(fullPath);
    } else if (entry.isFile() && entry.name === TARGET_FILE) {
      const content = await fs.readFile(fullPath, 'utf8');

      if (content.includes(CLIENT_DIRECTIVE)) {
        // Vérifie ce dossier et tous les parents
        let currentDir = path.dirname(fullPath);
        let hasStaticParams = false;

        while (currentDir.startsWith(APP_DIR)) {
          hasStaticParams = await hasGenerateStaticParams(currentDir);
          if (hasStaticParams) break;
          currentDir = path.dirname(currentDir);
        }

        if (!hasStaticParams) {
          console.log(`⚠️  ${fullPath} → client component sans generateStaticParams() dans un layout parent`);
        }
      }
    }
  }
}

scanDirectory(APP_DIR).catch(console.error);