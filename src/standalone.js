#!/usr/bin/env node

import { join, resolve } from 'path';
import { cwd } from 'process';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import chalk from 'chalk';
import { ConfigLoader } from './config/config-loader.js';
import { ParserManager } from './parsers/index.js';
import { RuleEngine } from './alerts/index.js';
import { LogAnalyzer } from './utils/log-analyzer.js';
import { FileReader } from './utils/file-reader.js';
import { ReportGenerator } from './reports/index.js';

const execAsync = promisify(exec);

// Get current directory (compatible with pkg)
const getAppDir = () => {
  if (process.pkg) {
    // Running as executable
    return resolve(process.execPath, '..');
  }
  // Running as script
  return cwd();
};

// Banner
console.log(chalk.cyan('\n╔════════════════════════════════════════════════════════════════╗'));
console.log(chalk.cyan('║') + chalk.bold.white('           🛡️  LogWatch - Security Log Analyzer 🛡️            ') + chalk.cyan('║'));
console.log(chalk.cyan('║') + '        Advanced Log Analysis & Threat Detection Tool       ' + chalk.cyan('║'));
console.log(chalk.cyan('╚════════════════════════════════════════════════════════════════╝\n'));

// Get log file path
let logFilePath = process.argv[2];

// If no file provided, show help
if (!logFilePath) {
  console.log(chalk.yellow('📁 No log file specified!\n'));
  console.log(chalk.white('Usage:'));
  console.log(chalk.gray('  1. Drag & drop a log file onto this executable'));
  console.log(chalk.gray('  2. Run: LogWatch.exe <path-to-log-file>'));
  console.log(chalk.gray('  3. Examples:'));
  console.log(chalk.gray('     LogWatch.exe C:\\logs\\auth.log'));
  console.log(chalk.gray('     LogWatch.exe /var/log/syslog\n'));
  
  console.log(chalk.cyan('Press any key to exit...'));
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.once('data', () => {
    process.exit(0);
  });
  
  // Auto-exit after 30 seconds
  setTimeout(() => {
    process.exit(0);
  }, 30000);
  
  return;
}

// Check if file exists
if (!fs.existsSync(logFilePath)) {
  console.error(chalk.red(`❌ Error: File not found: ${logFilePath}\n`));
  console.log(chalk.cyan('Press any key to exit...'));
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.once('data', () => {
    process.exit(1);
  });
  setTimeout(() => process.exit(1), 30000);
  return;
}

console.log(chalk.green(`✅ Log file found: ${logFilePath}\n`));
console.log(chalk.cyan('🔍 Starting analysis...\n'));

// Analyze the log file
try {
  const configLoader = new ConfigLoader();
  
  // Try to load config from executable directory or current directory
  const appDir = getAppDir();
  const configPath = join(appDir, 'config', 'default-rules.yaml');
  
  const config = fs.existsSync(configPath) 
    ? configLoader.load(configPath)
    : configLoader.load();

  const parserManager = new ParserManager();
  const ruleEngine = new RuleEngine(config.rules);
  const analyzer = new LogAnalyzer();
  const reporter = new ReportGenerator();

  const fileReader = new FileReader(logFilePath);

  fileReader.on('line', (line) => {
    const parsed = parserManager.parse(line);
    if (parsed) {
      analyzer.analyze(parsed);
      ruleEngine.evaluate(parsed);
    }
  });

  fileReader.on('end', async (lineCount) => {
    console.log(chalk.green(`✅ Processed ${lineCount} lines\n`));

    const stats = analyzer.getStats();
    const alerts = ruleEngine.getAlertHistory();

    console.log(chalk.cyan('📊 Statistics:'));
    console.log(chalk.white(`  Total logs: ${stats.total}`));
    console.log(chalk.white(`  Errors: ${stats.byLevel.error || 0}`));
    console.log(chalk.white(`  Warnings: ${stats.byLevel.warning || 0}`));
    console.log(chalk.red.bold(`  🚨 Security Alerts: ${alerts.length}\n`));

    if (alerts.length > 0) {
      console.log(chalk.yellow('⚠️  Alerts Triggered:'));
      
      // Group by severity
      const critical = alerts.filter(a => a.severity === 'critical');
      const errors = alerts.filter(a => a.severity === 'error');
      const warnings = alerts.filter(a => a.severity === 'warning');
      
      if (critical.length > 0) {
        console.log(chalk.red.bold(`  🔴 CRITICAL: ${critical.length} alerts`));
        critical.forEach(alert => {
          console.log(chalk.red(`     • ${alert.message}`));
        });
      }
      
      if (errors.length > 0) {
        console.log(chalk.yellow.bold(`  🟠 ERROR: ${errors.length} alerts`));
        errors.forEach(alert => {
          console.log(chalk.yellow(`     • ${alert.message}`));
        });
      }
      
      if (warnings.length > 0) {
        console.log(chalk.cyan.bold(`  🟡 WARNING: ${warnings.length} alerts`));
        warnings.forEach(alert => {
          console.log(chalk.cyan(`     • ${alert.message}`));
        });
      }
      console.log('');
    }

    // Generate reports
    console.log(chalk.cyan('📝 Generating reports...\n'));
    
    const txtReport = reporter.saveReport(stats, alerts, 'txt');
    const htmlReport = reporter.saveReport(stats, alerts, 'html');
    
    console.log(chalk.green(`✅ Text report: ${txtReport}`));
    console.log(chalk.green(`✅ HTML report: ${htmlReport}\n`));

    // Try to open HTML report in browser
    console.log(chalk.cyan('🌐 Opening HTML report in browser...\n'));
    
    try {
      if (process.platform === 'win32') {
        await execAsync(`start "" "${htmlReport}"`);
      } else if (process.platform === 'darwin') {
        await execAsync(`open "${htmlReport}"`);
      } else {
        await execAsync(`xdg-open "${htmlReport}"`);
      }
      console.log(chalk.green('✅ Report opened successfully!\n'));
    } catch (error) {
      console.log(chalk.yellow('⚠️  Could not auto-open report. Please open manually.\n'));
    }

    console.log(chalk.green.bold('✨ Analysis complete!\n'));
    console.log(chalk.cyan('Press any key to exit...'));
    
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.once('data', () => {
      process.exit(0);
    });
    
    // Auto-exit after 60 seconds
    setTimeout(() => {
      process.exit(0);
    }, 60000);
  });

  await fileReader.read();

} catch (error) {
  console.error(chalk.red(`\n❌ Error: ${error.message}\n`));
  console.log(chalk.cyan('Press any key to exit...'));
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.once('data', () => {
    process.exit(1);
  });
  setTimeout(() => process.exit(1), 30000);
}

