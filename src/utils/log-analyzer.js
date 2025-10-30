export class LogAnalyzer {
  constructor() {
    this.stats = {
      total: 0,
      byLevel: {},
      bySource: {},
      byHour: {},
      errors: [],
      warnings: [],
      topIPs: {},
      topPaths: {},
      statusCodes: {}
    };
  }

  analyze(logEntry) {
    this.stats.total++;

    const level = logEntry.level || 'info';
    this.stats.byLevel[level] = (this.stats.byLevel[level] || 0) + 1;

    const source = logEntry.source || 'unknown';
    this.stats.bySource[source] = (this.stats.bySource[source] || 0) + 1;

    if (logEntry.timestamp) {
      const hour = new Date(logEntry.timestamp).getHours();
      this.stats.byHour[hour] = (this.stats.byHour[hour] || 0) + 1;
    }

    if (level === 'error') {
      this.stats.errors.push({
        timestamp: logEntry.timestamp,
        message: logEntry.message,
        source: logEntry.source
      });
      if (this.stats.errors.length > 100) {
        this.stats.errors.shift();
      }
    }

    if (level === 'warning') {
      this.stats.warnings.push({
        timestamp: logEntry.timestamp,
        message: logEntry.message,
        source: logEntry.source
      });
      if (this.stats.warnings.length > 100) {
        this.stats.warnings.shift();
      }
    }

    if (logEntry.ip) {
      this.stats.topIPs[logEntry.ip] = (this.stats.topIPs[logEntry.ip] || 0) + 1;
    }

    if (logEntry.path) {
      this.stats.topPaths[logEntry.path] = (this.stats.topPaths[logEntry.path] || 0) + 1;
    }

    if (logEntry.status) {
      this.stats.statusCodes[logEntry.status] = (this.stats.statusCodes[logEntry.status] || 0) + 1;
    }
  }

  getStats() {
    return {
      ...this.stats,
      topIPs: this.getTop(this.stats.topIPs, 10),
      topPaths: this.getTop(this.stats.topPaths, 10),
      recentErrors: this.stats.errors.slice(-10),
      recentWarnings: this.stats.warnings.slice(-10)
    };
  }

  getTop(obj, limit = 10) {
    return Object.entries(obj)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([key, value]) => ({ key, value }));
  }

  reset() {
    this.stats = {
      total: 0,
      byLevel: {},
      bySource: {},
      byHour: {},
      errors: [],
      warnings: [],
      topIPs: {},
      topPaths: {},
      statusCodes: {}
    };
  }
}
