import fs from 'fs';
import readline from 'readline';
import { EventEmitter } from 'events';

export class FileReader extends EventEmitter {
  constructor(filePath, options = {}) {
    super();
    this.filePath = filePath;
    this.follow = options.follow || false;
    this.fromBeginning = options.fromBeginning !== false;
    this.position = 0;
  }

  async read() {
    if (!fs.existsSync(this.filePath)) {
      throw new Error(`File not found: ${this.filePath}`);
    }

    const stream = fs.createReadStream(this.filePath, {
      encoding: 'utf8',
      start: this.fromBeginning ? 0 : undefined
    });

    const rl = readline.createInterface({
      input: stream,
      crlfDelay: Infinity
    });

    let lineCount = 0;

    for await (const line of rl) {
      lineCount++;
      this.emit('line', line, lineCount);
    }

    this.emit('end', lineCount);

    if (this.follow) {
      this.watchFile();
    }
  }

  watchFile() {
    const stats = fs.statSync(this.filePath);
    this.position = stats.size;

    fs.watchFile(this.filePath, { interval: 1000 }, (curr, prev) => {
      if (curr.size > prev.size) {
        this.readNewLines();
      }
    });

    this.emit('watching');
  }

  readNewLines() {
    const stream = fs.createReadStream(this.filePath, {
      encoding: 'utf8',
      start: this.position
    });

    const rl = readline.createInterface({
      input: stream,
      crlfDelay: Infinity
    });

    rl.on('line', (line) => {
      this.emit('line', line);
    });

    rl.on('close', () => {
      const stats = fs.statSync(this.filePath);
      this.position = stats.size;
    });
  }

  stop() {
    fs.unwatchFile(this.filePath);
    this.emit('stopped');
  }
}
