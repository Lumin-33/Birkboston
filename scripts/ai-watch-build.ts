import { exec } from "child_process";
import fs from "fs";
import path from "path";

function runBuild(): Promise<string> {
  return new Promise((resolve) => {
    const build = exec("npm run build", { maxBuffer: 1024 * 1024 * 10 });

    let output = "";
    build.stdout?.on("data", (chunk) => process.stdout.write(chunk));
    build.stderr?.on("data", (chunk) => {
      process.stderr.write(chunk);
      output += chunk;
    });

    build.on("close", (code) => {
      if (code === 0) {
        console.log("✅ Build succeeded.");
        resolve("");
      } else {
        console.log("❌ Build failed.");
        resolve(output);
      }
    });
  });
}

async function watchAndFix() {
  let attempt = 1;

  while (true) {
    console.log(`\n🔁 Tentative de build #${attempt}...\n`);

    const errors = await runBuild();

    if (!errors) break;

    const errorsPath = path.join(process.cwd(), "build-errors.txt");
    fs.writeFileSync(errorsPath, errors, "utf-8");

    console.log("\n🤖 Lancement de la correction automatique via GPT...\n");

    await new Promise((resolve, reject) => {
      const fix = exec("npm run ai:fix-and-commit", { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
        if (error) {
          console.error("❌ Erreur GPT Fix:", stderr);
          reject(error);
        } else {
          console.log(stdout);
          resolve(true);
        }
      });
    });

    attempt++;
  }

  console.log("\n🎉 Build final réussi. Toutes les erreurs ont été corrigées.");
}

watchAndFix();
