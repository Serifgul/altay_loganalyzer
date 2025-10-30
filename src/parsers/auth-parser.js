import { BaseParser } from './base-parser.js';

export class AuthParser extends BaseParser {
  constructor() {
    super();
    this.name = 'auth';
    this.pattern = /^(\w+\s+\d+\s+\d+:\d+:\d+)\s+(\S+)\s+(\S+?)(?:\[(\d+)\])?:\s+(.*)$/;
  }

  test(line) {
    return this.pattern.test(line) && (
      line.includes('sshd') ||
      line.includes('sudo') ||
      line.includes('login') ||
      line.includes('authentication') ||
      line.includes('password')
    );
  }

  parse(line) {
    const match = line.match(this.pattern);
    if (!match) return null;

    const [, timestamp, hostname, process, pid, message] = match;

    const authInfo = this.extractAuthInfo(message);

    return this.normalize({
      timestamp: this.parseTimestamp(timestamp),
      hostname,
      process,
      pid: pid ? parseInt(pid) : null,
      message,
      level: this.detectLevel(message),
      source: 'auth',
      authType: authInfo.type,
      user: authInfo.user,
      status: authInfo.status,
      ip: authInfo.ip,
      raw: line
    });
  }

  parseTimestamp(ts) {
    const year = new Date().getFullYear();
    const date = new Date(`${ts} ${year}`);
    return date.toISOString();
  }

  extractAuthInfo(message) {
    const info = { type: null, user: null, status: null, ip: null };

    if (message.includes('Failed password')) {
      info.type = 'ssh';
      info.status = 'failed';
      const userMatch = message.match(/for (?:invalid user )?(\S+)/);
      if (userMatch) info.user = userMatch[1];
      const ipMatch = message.match(/from (\d+\.\d+\.\d+\.\d+)/);
      if (ipMatch) info.ip = ipMatch[1];
    } else if (message.includes('Accepted password')) {
      info.type = 'ssh';
      info.status = 'success';
      const userMatch = message.match(/for (\S+)/);
      if (userMatch) info.user = userMatch[1];
      const ipMatch = message.match(/from (\d+\.\d+\.\d+\.\d+)/);
      if (ipMatch) info.ip = ipMatch[1];
    } else if (message.includes('sudo')) {
      info.type = 'sudo';
      const userMatch = message.match(/(\S+)\s+:/);
      if (userMatch) info.user = userMatch[1];
      info.status = message.includes('incorrect password') ? 'failed' : 'success';
    } else if (message.includes('executed unknown binary') || message.includes('suspicious process')) {
      info.type = 'malware';
      info.status = 'suspicious';
      const userMatch = message.match(/User (\S+)/);
      if (userMatch) info.user = userMatch[1];
    } else if (message.includes('dumped core') || message.includes('ANOM_ABEND')) {
      info.type = 'malware';
      info.status = 'suspicious';
    } else if (message.includes('outbound connection') || message.includes('Detected outbound')) {
      info.type = 'network';
      info.status = 'suspicious';
    }

    return info;
  }

  detectLevel(message) {
    const lower = message.toLowerCase();
    if (lower.includes('failed') || lower.includes('invalid')) return 'warning';
    if (lower.includes('error')) return 'error';
    if (lower.includes('accepted')) return 'info';
    return 'info';
  }
}
