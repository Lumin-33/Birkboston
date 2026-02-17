const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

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

function checkPageParams(filepath) {
  const content = fs.readFileSync(filepath, "utf-8");
  const found = content.match(/params: (\{[^}]+\})/);
  if (found && !content.includes("Promise<")) {
    return filepath;
  }
  return null;
}

console.log("🔍 Vérification des fichiers page.tsx...");
const files = walk(baseDir);
const invalidFiles = files.map(checkPageParams).filter(Boolean);

if (invalidFiles.length > 0) {
  console.error("❌ Fichiers avec params mal typés :");
  invalidFiles.forEach((f) => console.error(" -", f));
  process.exit(1);
}

console.log("✅ Tous les fichiers page.tsx utilisent bien Promise<params>.");

// Lister les backups
const bakFiles = files.map(f => f + ".bak").filter(f => fs.existsSync(f));
if (bakFiles.length > 0) {
  console.log("\n📦 Fichiers .bak sauvegardés :");
  bakFiles.forEach(f => console.log(" -", f));
}

// Tester le build
console.log("\n🚧 Test du build Next.js...");
try {
  execSync("npm run build", { stdio: "inherit" });
  console.log("🎉 Build réussi !");
} catch (err) {
  console.error("🚨 Le build a échoué. Vérifie les logs ci-dessus.");
  process.exit(1);
}
