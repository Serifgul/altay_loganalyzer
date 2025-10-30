export class BaseParser {
  constructor() {
    this.name = 'base';
  }

  parse(line) {
    throw new Error('parse() must be implemented by subclass');
  }

  test(line) {
    throw new Error('test() must be implemented by subclass');
  }

  extractTimestamp(line) {
    return null;
  }

  normalize(data) {
    return {
      timestamp: data.timestamp || new Date().toISOString(),
      level: data.level || 'info',
      message: data.message || '',
      source: data.source || this.name,
      raw: data.raw || line,
      ...data
    };
  }
}
