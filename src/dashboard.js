import blessed from 'blessed';
import contrib from 'blessed-contrib';
import chalk from 'chalk';

export class Dashboard {
  constructor() {
    this.screen = null;
    this.grid = null;
    this.widgets = {};
    this.logBuffer = [];
    this.maxLogLines = 100;
  }

  initialize() {
    this.screen = blessed.screen({
      smartCSR: true,
      title: 'LogWatch - Real-time Log Analysis'
    });

    this.grid = new contrib.grid({
      rows: 12,
      cols: 12,
      screen: this.screen
    });

    this.createWidgets();
    this.setupKeyBindings();

    this.screen.render();
  }

  createWidgets() {
    this.widgets.stats = this.grid.set(0, 0, 3, 6, blessed.box, {
      label: ' Statistics ',
      tags: true,
      border: { type: 'line' },
      style: {
        border: { fg: 'cyan' }
      }
    });

    this.widgets.alerts = this.grid.set(0, 6, 3, 6, blessed.box, {
      label: ' Active Alerts ',
      tags: true,
      border: { type: 'line' },
      style: {
        border: { fg: 'red' }
      }
    });

    this.widgets.levelChart = this.grid.set(3, 0, 4, 6, contrib.bar, {
      label: ' Log Levels ',
      barWidth: 8,
      barSpacing: 2,
      xOffset: 0,
      maxHeight: 10,
      border: { type: 'line' },
      style: {
        border: { fg: 'yellow' }
      }
    });

    this.widgets.timeline = this.grid.set(3, 6, 4, 6, contrib.line, {
      label: ' Activity Timeline ',
      showLegend: true,
      legend: { width: 12 },
      border: { type: 'line' },
      style: {
        border: { fg: 'green' },
        line: 'yellow'
      }
    });

    this.widgets.logs = this.grid.set(7, 0, 5, 12, blessed.log, {
      label: ' Live Logs ',
      tags: true,
      border: { type: 'line' },
      scrollable: true,
      alwaysScroll: true,
      scrollbar: {
        ch: ' ',
        style: { bg: 'blue' }
      },
      style: {
        border: { fg: 'magenta' }
      }
    });
  }

  setupKeyBindings() {
    this.screen.key(['escape', 'q', 'C-c'], () => {
      return process.exit(0);
    });

    this.screen.key(['r'], () => {
      this.reset();
      this.screen.render();
    });

    this.screen.key(['p'], () => {
      this.widgets.logs.scroll(-5);
      this.screen.render();
    });

    this.screen.key(['n'], () => {
      this.widgets.logs.scroll(5);
      this.screen.render();
    });
  }

  updateStats(stats) {
    const content = [
      `{cyan-fg}Total Logs:{/cyan-fg} {bold}${stats.total}{/bold}`,
      '',
      '{yellow-fg}By Level:{/yellow-fg}',
      ...Object.entries(stats.byLevel).map(([level, count]) => {
        const color = this.getLevelColor(level);
        return `  {${color}}${level}:{/${color}} ${count}`;
      }),
      '',
      '{yellow-fg}By Source:{/yellow-fg}',
      ...Object.entries(stats.bySource).slice(0, 5).map(([source, count]) =>
        `  {white-fg}${source}:{/white-fg} ${count}`
      )
    ].join('\n');

    this.widgets.stats.setContent(content);
    this.screen.render();
  }

  updateAlerts(alerts) {
    if (alerts.length === 0) {
      this.widgets.alerts.setContent('{green-fg}No active alerts{/green-fg}');
    } else {
      const content = alerts.slice(-5).map(alert => {
        const color = alert.severity === 'critical' ? 'red-fg' :
                     alert.severity === 'error' ? 'yellow-fg' : 'white-fg';
        return `{${color}}[${alert.severity.toUpperCase()}]{/${color}} ${alert.message}`;
      }).join('\n');

      this.widgets.alerts.setContent(content);
    }
    this.screen.render();
  }

  updateLevelChart(stats) {
    const levels = ['info', 'warning', 'error', 'critical'];
    const data = levels.map(level => stats.byLevel[level] || 0);

    this.widgets.levelChart.setData({
      titles: levels,
      data: data
    });
  }

  updateTimeline(timelineData) {
    if (!timelineData || timelineData.length === 0) return;

    this.widgets.timeline.setData(timelineData);
    this.screen.render();
  }

  addLog(logEntry) {
    const color = this.getLevelColor(logEntry.level);
    const time = new Date(logEntry.timestamp).toLocaleTimeString();
    const logLine = `{gray-fg}[${time}]{/gray-fg} {${color}}[${logEntry.level.toUpperCase()}]{/${color}} {white-fg}${logEntry.message}{/white-fg}`;

    this.logBuffer.push(logLine);
    if (this.logBuffer.length > this.maxLogLines) {
      this.logBuffer.shift();
    }

    this.widgets.logs.log(logLine);
  }

  getLevelColor(level) {
    const colors = {
      info: 'cyan-fg',
      warning: 'yellow-fg',
      error: 'red-fg',
      critical: 'magenta-fg'
    };
    return colors[level] || 'white-fg';
  }

  reset() {
    this.logBuffer = [];
    this.widgets.logs.setContent('');
  }

  destroy() {
    if (this.screen) {
      this.screen.destroy();
    }
  }
}
