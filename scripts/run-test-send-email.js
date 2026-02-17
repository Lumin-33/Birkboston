const { spawn } = require('child_process');
const args = ['-r', 'ts-node/register', 'scripts/test-send-email.ts'];
const p = spawn(process.execPath, args, { stdio: 'inherit', env: process.env });

p.on('close', (code) => process.exit(code));
