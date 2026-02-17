import fs from "fs";
import path from "path";
import { config } from "dotenv";
import OpenAI from "openai";
import simpleGit from "simple-git";

config();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const git = simpleGit();

const ERRORS_PATH = path.join(process.cwd(), "build-errors.txt");
const FIXES_PATH = path.join(process.cwd(), "build-fixes.md");

const forcedPatches = [
  {
    file: "components/language-switcher.tsx",
    original: "import { usePathname, useRouter } from 'next-intl/client';",
    replacement: "import { usePathname, useRouter } from 'next/navigation';",
    explanation: "Fix: remplacement direct sans GPT"
  }
];

async function getFixSuggestion(): Promise<string> {
  const errors = fs.readFileSync(ERRORS_PATH, "utf-8").trim();

  if (!errors) throw new Error("Aucune erreur trouvée.");

  const prompt = `
Tu es GPT Fixer. Voici des erreurs TypeScript dans un projet Next.js 15 App Router :

${errors}

⚠️ Règles fixes à respecter systématiquement :
- Si une erreur concerne 'next-intl/client' → remplacer 'usePathname' et 'useRouter' par ceux de 'next/navigation'

Propose des correctifs automatiques dans un format JSON :

[
  {
    "file": "components/language-switcher.tsx",
    "original": "import { usePathname, useRouter } from 'next-intl/client';",
    "replacement": "import { usePathname, useRouter } from 'next/navigation';",
    "explanation": "Fix: remplacer les imports obsolètes next-intl/client par ceux natifs next/navigation"
  },
  ...
]
`;

  const res = await openai.chat.completions.create({
    model: "gpt-4",
    temperature: 0.2,
    messages: [{ role: "user", content: prompt }],
  });

  return res.choices[0]?.message.content || "";
}

async function applyPatchesAndCommit() {
  console.log("🧠 GPT génère les correctifs...");
  const raw = await getFixSuggestion();

  fs.writeFileSync(FIXES_PATH, raw, "utf-8");

  let fixes;
  try {
    fixes = JSON.parse(raw);
  } catch (e) {
    console.error("❌ GPT a retourné un contenu invalide (pas JSON). Utilisation des correctifs forcés uniquement.");
    fixes = [];
  }

  fixes = [...forcedPatches, ...fixes];

  for (const fix of fixes) {
    const filePath = path.join(process.cwd(), fix.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️ Fichier non trouvé : ${fix.file}`);
      continue;
    }

    const source = fs.readFileSync(filePath, "utf-8");

    if (!source.includes(fix.original)) {
      console.warn(`⚠️ Le code original ne correspond pas : ${fix.original}`);
      continue;
    }

    const updated = source.replace(fix.original, fix.replacement);
    fs.writeFileSync(filePath, updated, "utf-8");

    console.log(`✅ Patch appliqué à ${fix.file}`);
  }

  const branchName = `fix/build-errors/${Date.now()}`;

  await git.checkoutLocalBranch(branchName);
  await git.add(".");
  await git.commit("🤖 fix: auto-generated TypeScript build fixes via GPT");
  console.log(`✅ Commit fait sur la branche ${branchName}`);
}

applyPatchesAndCommit().catch(console.error);
