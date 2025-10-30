import { SyslogParser } from './syslog-parser.js';
import { NginxParser } from './nginx-parser.js';
import { AuthParser } from './auth-parser.js';

export class ParserManager {
  constructor() {
    this.parsers = [
      new AuthParser(),
      new NginxParser(),
      new SyslogParser()
    ];
  }

  parse(line) {
    if (!line || line.trim() === '') return null;

    for (const parser of this.parsers) {
      if (parser.test(line)) {
        try {
          return parser.parse(line);
        } catch (error) {
          console.error(`Parser ${parser.name} failed:`, error.message);
        }
      }
    }

    return {
      timestamp: new Date().toISOString(),
      level: 'info',
      message: line,
      source: 'unknown',
      raw: line
    };
  }

  addParser(parser) {
    this.parsers.unshift(parser);
  }
}

export { SyslogParser, NginxParser, AuthParser };
