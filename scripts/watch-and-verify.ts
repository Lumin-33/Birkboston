// scripts/watch-and-verify.ts

import { exec } from "child_process";
import fs from "fs";
import path from "path";

const outputFile = path.join(process.cwd(), "build-errors.txt");

function runBuild() {
  console.clear();
  console.log("⏳ Build en cours...");

  const buildProcess = exec("next build", { env: process.env });

  let fullOutput = "";
  buildProcess.stdout?.on("data", (data) => {
    process.stdout.write(data);
    fullOutput += data;
  });

  buildProcess.stderr?.on("data", (data) => {
    process.stderr.write(data);
    fullOutput += data;
  });

  buildProcess.on("close", (code) => {
    const hasError = code !== 0;

    const filtered = fullOutput
      .split("\n")
      .filter((line) =>
        /Type error:|Type '.*' is not assignable to type|Expected|Missing/.test(line)
      )
      .join("\n");

    fs.writeFileSync(outputFile, hasError ? filtered || fullOutput : "", "utf-8");

    if (hasError) {
      console.log("\n❌ Erreurs détectées.");
      console.log(`📄 Erreurs enregistrées dans ${outputFile}`);
      exec(`code ${outputFile}`); // Ouvre dans VS Code automatiquement
    } else {
      console.log("\n✅ Build sans erreur !");
    }
  });
}

runBuild();
