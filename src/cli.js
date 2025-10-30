#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import { ParserManager } from './parsers/index.js';
import { RuleEngine } from './alerts/index.js';
import { LogAnalyzer } from './utils/log-analyzer.js';
import { FileReader } from './utils/file-reader.js';
import { ReportGenerator } from './reports/index.js';
import { ConfigLoader } from './config/config-loader.js';
import { Dashboard } from './dashboard.js';

const program = new Command();

program
  .name('logwatch')
  .description('CLI-based Log Analysis and Alert Tool')
  .version('1.0.0');

program
  .command('analyze')
  .description('Analyze log file and generate report')
  .argument('<file>', 'Path to log file')
  .option('-c, --config <path>', 'Path to config file')
  .option('-f, --format <format>', 'Report format (txt, json, html)', 'txt')
  .option('-o, --output <path>', 'Output file path')
  .action(async (file, options) => {
    try {
      console.log(chalk.cyan('Starting log analysis...'));

      const configLoader = new ConfigLoader();
      // Use default-rules.yaml if no config specified
      const configPath = options.config || './config/default-rules.yaml';
      const config = configLoader.load(configPath);

      const parserManager = new ParserManager();
      const ruleEngine = new RuleEngine(config.rules);
      const analyzer = new LogAnalyzer();
      const reporter = new ReportGenerator();

      const fileReader = new FileReader(file);

      fileReader.on('line', (line) => {
        const parsed = parserManager.parse(line);
        if (parsed) {
          analyzer.analyze(parsed);
          ruleEngine.evaluate(parsed);
        }
      });

      fileReader.on('end', (lineCount) => {
        console.log(chalk.green(`✓ Processed ${lineCount} lines`));

        const stats = analyzer.getStats();
        const alerts = ruleEngine.getAlertHistory();

        console.log(chalk.cyan('\nStatistics:'));
        console.log(`  Total logs: ${stats.total}`);
        console.log(`  Errors: ${stats.byLevel.error || 0}`);
        console.log(`  Warnings: ${stats.byLevel.warning || 0}`);
        console.log(`  Alerts: ${alerts.length}`);

        if (alerts.length > 0) {
          console.log(chalk.yellow('\nAlerts Triggered:'));
          alerts.forEach(alert => {
            const color = alert.severity === 'critical' ? chalk.red :
                         alert.severity === 'error' ? chalk.yellow : chalk.white;
            console.log(color(`  [${alert.severity.toUpperCase()}] ${alert.message}`));
          });
        }

        let reportPath;
        if (options.output) {
          // Save to specified path
          const content = options.format === 'json' ? reporter.generateJSONReport(stats, alerts) :
                         options.format === 'html' ? reporter.generateHTMLReport(stats, alerts) :
                         reporter.generateTextReport(stats, alerts);
          fs.writeFileSync(options.output, content);
          reportPath = options.output;
        } else {
          reportPath = reporter.saveReport(stats, alerts, options.format);
        }
        console.log(chalk.green(`\n✓ Report saved: ${reportPath}`));
      });

      await fileReader.read();

    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

program
  .command('watch')
  .description('Watch log file in real-time with dashboard')
  .argument('<file>', 'Path to log file')
  .option('-c, --config <path>', 'Path to config file')
  .option('--no-dashboard', 'Disable dashboard view')
  .action(async (file, options) => {
    try {
      const configLoader = new ConfigLoader();
      // Use default-rules.yaml if no config specified
      const configPath = options.config || './config/default-rules.yaml';
      const config = configLoader.load(configPath);

      const parserManager = new ParserManager();
      const ruleEngine = new RuleEngine(config.rules);
      const analyzer = new LogAnalyzer();

      let dashboard = null;
      if (options.dashboard) {
        dashboard = new Dashboard();
        dashboard.initialize();
      }

      const fileReader = new FileReader(file, { follow: true });

      fileReader.on('line', (line) => {
        const parsed = parserManager.parse(line);
        if (!parsed) return;

        analyzer.analyze(parsed);
        const alerts = ruleEngine.evaluate(parsed);

        if (dashboard) {
          dashboard.addLog(parsed);
          dashboard.updateStats(analyzer.getStats());
          dashboard.updateLevelChart(analyzer.getStats());
          if (alerts.length > 0) {
            dashboard.updateAlerts(ruleEngine.getAlertHistory());
          }
        } else {
          const time = new Date(parsed.timestamp).toLocaleTimeString();
          const levelColor = parsed.level === 'error' ? chalk.red :
                           parsed.level === 'warning' ? chalk.yellow : chalk.cyan;
          console.log(`[${time}] ${levelColor(parsed.level.toUpperCase())} ${parsed.message}`);

          alerts.forEach(alert => {
            const color = alert.severity === 'critical' ? chalk.red :
                         alert.severity === 'error' ? chalk.yellow : chalk.white;
            console.log(color(`[ALERT] ${alert.message}`));
          });
        }
      });

      fileReader.on('watching', () => {
        if (!dashboard) {
          console.log(chalk.green('✓ Watching log file... (Press Ctrl+C to stop)'));
        }
      });

      await fileReader.read();

    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

program
  .command('init-config')
  .description('Generate default configuration file')
  .option('-o, --output <path>', 'Output path', './logwatch.yaml')
  .action((options) => {
    try {
      const configLoader = new ConfigLoader();
      const path = configLoader.generateDefaultConfig(options.output);
      console.log(chalk.green(`✓ Config file created: ${path}`));
    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

program
  .command('test-parser')
  .description('Test log parser with a sample log line')
  .argument('<line>', 'Log line to parse')
  .action((line) => {
    const parserManager = new ParserManager();
    const parsed = parserManager.parse(line);

    if (parsed) {
      console.log(chalk.green('✓ Successfully parsed:'));
      console.log(JSON.stringify(parsed, null, 2));
    } else {
      console.log(chalk.yellow('⚠ Could not parse log line'));
    }
  });

program.parse();
