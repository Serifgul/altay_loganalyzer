#!/usr/bin/env node

// CommonJS wrapper for pkg compatibility
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Banner
console.log('\n╔════════════════════════════════════════════════════════════════╗');
console.log('║           🛡️  LogWatch - Security Log Analyzer 🛡️            ║');
console.log('║        Advanced Log Analysis & Threat Detection Tool       ║');
console.log('╚════════════════════════════════════════════════════════════════╝\n');

// Get log file path
let logFilePath = process.argv[2];

// If no file provided, show help
if (!logFilePath) {
  console.log('📁 No log file specified!\n');
  console.log('Usage:');
  console.log('  1. Drag & drop a log file onto this executable');
  console.log('  2. Run: LogWatch.exe <path-to-log-file>');
  console.log('  3. Examples:');
  console.log('     LogWatch.exe C:\\logs\\auth.log');
  console.log('     LogWatch.exe examples\\brute.log\n');
  
  console.log('Press any key to exit...');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.once('data', () => {
    process.exit(0);
  });
  
  setTimeout(() => {
    process.exit(0);
  }, 30000);
  
  return;
}

// Check if file exists
if (!fs.existsSync(logFilePath)) {
  console.error(`❌ Error: File not found: ${logFilePath}\n`);
  console.log('Press any key to exit...');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.once('data', () => {
    process.exit(1);
  });
  setTimeout(() => process.exit(1), 30000);
  return;
}

console.log(`✅ Log file found: ${logFilePath}\n`);
console.log('🔍 Starting analysis...\n');

// Get the directory where the executable is located
const appDir = process.pkg ? path.dirname(process.execPath) : __dirname;
const cliScript = path.join(appDir, 'src', 'cli.js');

// Run the CLI with the log file
const nodeExe = process.execPath;
const args = [cliScript, 'analyze', logFilePath, '-f', 'html'];

console.log('Running analysis...\n');

const child = spawn(nodeExe, args, {
  stdio: 'inherit',
  cwd: appDir
});

child.on('close', (code) => {
  if (code === 0) {
    console.log('\n✨ Analysis complete!\n');
  } else {
    console.error(`\n❌ Analysis failed with code ${code}\n`);
  }
  
  console.log('Press any key to exit...');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.once('data', () => {
    process.exit(code);
  });
  
  setTimeout(() => {
    process.exit(code);
  }, 60000);
});

