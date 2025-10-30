import fs from 'fs';
import yaml from 'js-yaml';
import path from 'path';

export class ConfigLoader {
  constructor() {
    this.defaultConfig = {
      rules: [
        {
          name: 'High Error Rate',
          enabled: true,
          condition: {
            level: 'error'
          },
          threshold: 10,
          timeWindow: 60,
          severity: 'critical',
          action: 'log',
          message: 'High number of errors detected'
        },
        {
          name: 'Failed SSH Attempts',
          enabled: true,
          condition: {
            pattern: 'Failed password',
            source: 'auth'
          },
          threshold: 5,
          timeWindow: 300,
          severity: 'warning',
          action: 'log',
          message: 'Multiple failed SSH login attempts detected'
        },
        {
          name: 'HTTP 5xx Errors',
          enabled: true,
          condition: {
            statusRange: { min: 500, max: 599 }
          },
          threshold: 20,
          timeWindow: 60,
          severity: 'error',
          action: 'log',
          message: 'High rate of server errors (5xx)'
        }
      ],
      reporting: {
        formats: ['txt', 'html', 'json'],
        outputDir: './reports'
      },
      dashboard: {
        refreshInterval: 1000,
        maxLogLines: 100
      }
    };
  }

  load(configPath) {
    if (!configPath) {
      return this.defaultConfig;
    }

    if (!fs.existsSync(configPath)) {
      console.warn(`Config file not found: ${configPath}`);
      return this.defaultConfig;
    }

    try {
      const ext = path.extname(configPath).toLowerCase();
      const content = fs.readFileSync(configPath, 'utf8');

      let config;
      if (ext === '.json') {
        config = JSON.parse(content);
      } else if (ext === '.yaml' || ext === '.yml') {
        config = yaml.load(content);
      } else {
        throw new Error(`Unsupported config format: ${ext}`);
      }

      return this.mergeWithDefaults(config);
    } catch (error) {
      console.error(`Error loading config: ${error.message}`);
      return this.defaultConfig;
    }
  }

  mergeWithDefaults(config) {
    return {
      ...this.defaultConfig,
      ...config,
      rules: config.rules || this.defaultConfig.rules,
      reporting: {
        ...this.defaultConfig.reporting,
        ...(config.reporting || {})
      },
      dashboard: {
        ...this.defaultConfig.dashboard,
        ...(config.dashboard || {})
      }
    };
  }

  save(config, outputPath) {
    const ext = path.extname(outputPath).toLowerCase();
    let content;

    if (ext === '.json') {
      content = JSON.stringify(config, null, 2);
    } else if (ext === '.yaml' || ext === '.yml') {
      content = yaml.dump(config);
    } else {
      throw new Error(`Unsupported config format: ${ext}`);
    }

    fs.writeFileSync(outputPath, content, 'utf8');
    return outputPath;
  }

  generateDefaultConfig(outputPath) {
    return this.save(this.defaultConfig, outputPath);
  }
}
