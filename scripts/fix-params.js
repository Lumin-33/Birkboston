const fs = require("fs");
const path = require("path");

const baseDir = path.resolve(__dirname, "../app");

function walk(dir) {
  let results = [];
  fs.readdirSync(dir).forEach((file) => {
    const filepath = path.join(dir, file);
    const stat = fs.statSync(filepath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(filepath));
    } else if (file === "page.tsx") {
      results.push(filepath);
    }
  });
  return results;
}

function fixFile(filepath) {
  const content = fs.readFileSync(filepath, "utf-8");
  const lines = content.split("\n");
  let modified = false;

  const newLines = lines.map((line) => {
    if (
      line.includes("params: {") &&
      !line.includes("Promise") &&
      !line.includes("any") &&
      !line.includes(": any")
    ) {
      modified = true;
      return line.replace(
        /params: \{([^}]+)\}/,
        "params: Promise<{ $1 }>"
      );
    }
    return line;
  });

  if (modified) {
    const backupPath = filepath + ".bak";
    fs.writeFileSync(backupPath, content); // backup
    fs.writeFileSync(filepath, newLines.join("\n"));
    console.log(`✅ Corrigé : ${filepath} (backup → ${path.basename(backupPath)})`);
  }
}

const files = walk(baseDir);
console.log(`🔧 Correction automatique de ${files.length} fichiers page.tsx...\n`);
files.forEach(fixFile);
