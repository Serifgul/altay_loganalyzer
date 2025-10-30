import { BaseParser } from './base-parser.js';

export class NginxParser extends BaseParser {
  constructor() {
    super();
    this.name = 'nginx';
    this.accessPattern = /^(\S+)\s+-\s+(\S+)\s+\[([^\]]+)\]\s+"(\S+)\s+(\S+)\s+(\S+)"\s+(\d+)\s+(\d+)\s+"([^"]*)"\s+"([^"]*)"/;
    this.errorPattern = /^(\d{4}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})\s+\[(\w+)\]\s+(\d+)#(\d+):\s+(.*)$/;
  }

  test(line) {
    return this.accessPattern.test(line) || this.errorPattern.test(line);
  }

  parse(line) {
    const accessMatch = line.match(this.accessPattern);
    if (accessMatch) {
      return this.parseAccess(accessMatch, line);
    }

    const errorMatch = line.match(this.errorPattern);
    if (errorMatch) {
      return this.parseError(errorMatch, line);
    }

    return null;
  }

  parseAccess(match, line) {
    const [, ip, user, timestamp, method, path, protocol, status, bytes, referer, userAgent] = match;

    return this.normalize({
      timestamp: this.parseAccessTimestamp(timestamp),
      ip,
      user: user !== '-' ? user : null,
      method,
      path,
      protocol,
      status: parseInt(status),
      bytes: parseInt(bytes),
      referer: referer !== '-' ? referer : null,
      userAgent,
      level: this.statusToLevel(parseInt(status)),
      message: `${method} ${path} ${status}`,
      type: 'access',
      source: 'nginx',
      raw: line
    });
  }

  parseError(match, line) {
    const [, timestamp, level, pid, tid, message] = match;

    return this.normalize({
      timestamp: this.parseErrorTimestamp(timestamp),
      level: level || 'error',
      pid: parseInt(pid),
      tid: parseInt(tid),
      message,
      type: 'error',
      raw: line
    });
  }

  parseAccessTimestamp(ts) {
    const date = new Date(ts.replace(':', ' '));
    return date.toISOString();
  }

  parseErrorTimestamp(ts) {
    const date = new Date(ts.replace(/\//g, '-'));
    return date.toISOString();
  }

  statusToLevel(status) {
    if (status >= 500) return 'error';
    if (status >= 400) return 'warning';
    if (status >= 300) return 'info';
    return 'info';
  }
}
