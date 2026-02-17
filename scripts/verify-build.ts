// scripts/verify-build.ts

import { exec } from "child_process";
import fs from "fs";
import path from "path";

const outputFile = path.join(process.cwd(), "build-errors.txt");

function runBuild() {
  const buildProcess = exec("next build", { env: process.env });

  let errorLog = "";
  buildProcess.stdout?.on("data", (data) => {
    process.stdout.write(data);
  });

  buildProcess.stderr?.on("data", (data) => {
    errorLog += data;
    process.stderr.write(data);
  });

  buildProcess.on("close", (code) => {
    if (code !== 0) {
      console.log("\n❌ Build échoué. Extraction des erreurs...");

      // Filtrage basique des erreurs TypeScript
      const tsErrors = errorLog
        .split("\n")
        .filter((line) =>
          line.includes("Type error:") || line.includes("Type") && line.includes("not assignable")
        )
        .join("\n");

      fs.writeFileSync(outputFile, tsErrors || errorLog, "utf-8");

      console.log(`\n📄 Les erreurs ont été sauvegardées dans ${outputFile}`);
    } else {
      console.log("\n✅ Build réussi sans erreur !");
      fs.writeFileSync(outputFile, "", "utf-8");
    }
  });
}

runBuild();
