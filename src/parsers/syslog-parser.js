import { BaseParser } from './base-parser.js';

export class SyslogParser extends BaseParser {
  constructor() {
    super();
    this.name = 'syslog';
    this.pattern = /^(\w+\s+\d+\s+\d+:\d+:\d+)\s+(\S+)\s+(\S+?)(?:\[(\d+)\])?:\s+(.*)$/;
  }

  test(line) {
    return this.pattern.test(line);
  }

  parse(line) {
    const match = line.match(this.pattern);
    if (!match) return null;

    const [, timestamp, hostname, process, pid, message] = match;

    return this.normalize({
      timestamp: this.parseTimestamp(timestamp),
      hostname,
      process,
      pid: pid ? parseInt(pid) : null,
      message,
      level: this.detectLevel(message),
      source: 'syslog',
      ip: this.extractIP(message),
      raw: line
    });
  }

  extractIP(message) {
    const ipMatch = message.match(/(\d+\.\d+\.\d+\.\d+)/);
    return ipMatch ? ipMatch[1] : null;
  }

  parseTimestamp(ts) {
    const year = new Date().getFullYear();
    const date = new Date(`${ts} ${year}`);
    return date.toISOString();
  }

  detectLevel(message) {
    const lower = message.toLowerCase();
    if (lower.includes('error') || lower.includes('fail')) return 'error';
    if (lower.includes('warn')) return 'warning';
    if (lower.includes('crit') || lower.includes('fatal')) return 'critical';
    return 'info';
  }
}
