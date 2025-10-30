import fs from 'fs';
import path from 'path';

export class ReportGenerator {
  constructor() {
    this.reportDir = './reports';
  }

  ensureReportDir() {
    if (!fs.existsSync(this.reportDir)) {
      fs.mkdirSync(this.reportDir, { recursive: true });
    }
  }

  generateTextReport(stats, alerts) {
    const lines = [];
    const timestamp = new Date().toISOString();

    lines.push('╔' + '═'.repeat(98) + '╗');
    lines.push('║' + ' '.repeat(30) + 'SECURITY LOG ANALYSIS REPORT' + ' '.repeat(40) + '║');
    lines.push('║' + ' '.repeat(30) + `Generated: ${timestamp}` + ' '.repeat(98 - 30 - timestamp.length - 12) + '║');
    lines.push('╚' + '═'.repeat(98) + '╝');
    lines.push('');

    // Executive Summary
    lines.push('┌─ EXECUTIVE SUMMARY ' + '─'.repeat(78) + '┐');
    lines.push(`│ Total Logs Processed: ${stats.total.toString().padEnd(82)} │`);
    lines.push(`│ Security Alerts: ${alerts.length.toString().padEnd(87)} │`);
    lines.push(`│ Error Count: ${(stats.byLevel.error || 0).toString().padEnd(91)} │`);
    lines.push(`│ Warning Count: ${(stats.byLevel.warning || 0).toString().padEnd(89)} │`);
    lines.push('└' + '─'.repeat(98) + '┘');
    lines.push('');

    // Security Alerts - Detailed
    if (alerts && alerts.length > 0) {
      lines.push('┌─ SECURITY ALERTS (DETAILED) ' + '─'.repeat(68) + '┐');
      lines.push('│');
      
      // Group alerts by severity
      const criticalAlerts = alerts.filter(a => a.severity === 'critical');
      const errorAlerts = alerts.filter(a => a.severity === 'error');
      const warningAlerts = alerts.filter(a => a.severity === 'warning');
      
      if (criticalAlerts.length > 0) {
        lines.push(`│ 🔴 CRITICAL ALERTS (${criticalAlerts.length})` + ' '.repeat(98 - 27 - criticalAlerts.length.toString().length) + '│');
        lines.push('│' + ' '.repeat(98) + '│');
        criticalAlerts.forEach((alert, index) => {
          this.addDetailedAlert(lines, alert, index + 1);
        });
      }
      
      if (errorAlerts.length > 0) {
        lines.push(`│ 🟠 ERROR ALERTS (${errorAlerts.length})` + ' '.repeat(98 - 23 - errorAlerts.length.toString().length) + '│');
        lines.push('│' + ' '.repeat(98) + '│');
        errorAlerts.forEach((alert, index) => {
          this.addDetailedAlert(lines, alert, index + 1);
        });
      }
      
      if (warningAlerts.length > 0) {
        lines.push(`│ 🟡 WARNING ALERTS (${warningAlerts.length})` + ' '.repeat(98 - 25 - warningAlerts.length.toString().length) + '│');
        lines.push('│' + ' '.repeat(98) + '│');
        warningAlerts.forEach((alert, index) => {
          this.addDetailedAlert(lines, alert, index + 1);
        });
      }
      
      lines.push('└' + '─'.repeat(98) + '┘');
      lines.push('');
    }

    // Statistics
    lines.push('┌─ LOG STATISTICS ' + '─'.repeat(81) + '┐');
    lines.push('│');
    lines.push('│ Log Levels Distribution:' + ' '.repeat(74) + '│');
    Object.entries(stats.byLevel).forEach(([level, count]) => {
      const percentage = ((count / stats.total) * 100).toFixed(2);
      const bar = '█'.repeat(Math.floor(percentage / 2));
      lines.push(`│   ${level.toUpperCase().padEnd(10)} ${count.toString().padStart(6)} (${percentage.padStart(5)}%)  ${bar.padEnd(50)}│`);
    });
    lines.push('│' + ' '.repeat(98) + '│');
    lines.push('│ Log Sources:' + ' '.repeat(86) + '│');
    Object.entries(stats.bySource).forEach(([source, count]) => {
      lines.push(`│   ${source.padEnd(15)} ${count.toString().padStart(6)} logs` + ' '.repeat(98 - 30 - count.toString().length) + '│');
    });
    lines.push('└' + '─'.repeat(98) + '┘');
    lines.push('');

    if (stats.topIPs && stats.topIPs.length > 0) {
      lines.push('┌─ TOP IP ADDRESSES ' + '─'.repeat(79) + '┐');
      stats.topIPs.slice(0, 10).forEach(({ key, value }, index) => {
        const threat = alerts.some(a => a.groupBy && a.groupBy.value === key) ? ' ⚠️ ' : '    ';
        lines.push(`│ ${(index + 1).toString().padStart(2)}. ${key.padEnd(20)} ${value.toString().padStart(6)} requests${threat}` + ' '.repeat(98 - 40 - value.toString().length - threat.length) + '│');
      });
      lines.push('└' + '─'.repeat(98) + '┘');
      lines.push('');
    }

    lines.push('╔' + '═'.repeat(98) + '╗');
    lines.push('║' + ' '.repeat(40) + 'END OF REPORT' + ' '.repeat(45) + '║');
    lines.push('╚' + '═'.repeat(98) + '╝');

    return lines.join('\n');
  }

  addDetailedAlert(lines, alert, index) {
    lines.push(`│   Alert #${index}: ${alert.rule}` + ' '.repeat(98 - 15 - index.toString().length - alert.rule.length) + '│');
    lines.push(`│   Message: ${alert.message}` + ' '.repeat(98 - 14 - alert.message.length) + '│');
    lines.push(`│   Time: ${alert.timestamp}` + ' '.repeat(98 - 10 - alert.timestamp.length) + '│');
    lines.push(`│   Count: ${alert.count} events in ${alert.timeWindow} seconds` + ' '.repeat(98 - 18 - alert.count.toString().length - alert.timeWindow.toString().length) + '│');
    
    if (alert.groupBy) {
      lines.push(`│   Grouped By: ${alert.groupBy.field} = ${alert.groupBy.value}` + ' '.repeat(98 - 19 - alert.groupBy.field.length - (alert.groupBy.value || 'null').toString().length) + '│');
    }
    
    if (alert.sample) {
      lines.push(`│   Sample Log Entry:` + ' '.repeat(78) + '│');
      const logPreview = (alert.sample.raw || alert.sample.message || '').substring(0, 90);
      lines.push(`│     ${logPreview}` + ' '.repeat(98 - 7 - logPreview.length) + '│');
      
      if (alert.sample.ip) {
        lines.push(`│     Source IP: ${alert.sample.ip}` + ' '.repeat(98 - 19 - alert.sample.ip.length) + '│');
      }
      if (alert.sample.user) {
        lines.push(`│     User: ${alert.sample.user}` + ' '.repeat(98 - 14 - alert.sample.user.length) + '│');
      }
    }
    
    lines.push('│' + ' '.repeat(98) + '│');
  }

  generateJSONReport(stats, alerts) {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      summary: {
        total: stats.total,
        byLevel: stats.byLevel,
        bySource: stats.bySource
      },
      details: {
        topIPs: stats.topIPs,
        topPaths: stats.topPaths,
        statusCodes: stats.statusCodes,
        recentErrors: stats.recentErrors,
        recentWarnings: stats.recentWarnings
      },
      alerts: alerts
    }, null, 2);
  }

  generateHTMLReport(stats, alerts) {
    const timestamp = new Date().toISOString();

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Log Analysis Report</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      margin: 0;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      padding: 30px;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 {
      color: #333;
      border-bottom: 3px solid #4CAF50;
      padding-bottom: 10px;
    }
    h2 {
      color: #555;
      margin-top: 30px;
      border-bottom: 1px solid #ddd;
      padding-bottom: 5px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin: 20px 0;
    }
    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
    }
    .stat-value {
      font-size: 32px;
      font-weight: bold;
    }
    .stat-label {
      font-size: 14px;
      opacity: 0.9;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    th {
      background: #4CAF50;
      color: white;
      font-weight: bold;
    }
    tr:hover {
      background: #f5f5f5;
    }
    .alert {
      background: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 15px;
      margin: 10px 0;
      border-radius: 4px;
    }
    .alert.critical {
      background: #f8d7da;
      border-left-color: #dc3545;
    }
    .alert.error {
      background: #f8d7da;
      border-left-color: #dc3545;
    }
    .footer {
      margin-top: 30px;
      text-align: center;
      color: #999;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Log Analysis Report</h1>
    <p>Generated: ${timestamp}</p>

    <div class="stats">
      <div class="stat-card">
        <div class="stat-value">${stats.total}</div>
        <div class="stat-label">Total Logs</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.byLevel.error || 0}</div>
        <div class="stat-label">Errors</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${stats.byLevel.warning || 0}</div>
        <div class="stat-label">Warnings</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${alerts.length}</div>
        <div class="stat-label">Alerts</div>
      </div>
    </div>

    <h2>Log Levels Distribution</h2>
    <table>
      <tr>
        <th>Level</th>
        <th>Count</th>
        <th>Percentage</th>
      </tr>
      ${Object.entries(stats.byLevel).map(([level, count]) => `
      <tr>
        <td>${level.toUpperCase()}</td>
        <td>${count}</td>
        <td>${((count / stats.total) * 100).toFixed(2)}%</td>
      </tr>
      `).join('')}
    </table>

    ${stats.topIPs && stats.topIPs.length > 0 ? `
    <h2>Top IP Addresses</h2>
    <table>
      <tr>
        <th>#</th>
        <th>IP Address</th>
        <th>Requests</th>
      </tr>
      ${stats.topIPs.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${item.key}</td>
        <td>${item.value}</td>
      </tr>
      `).join('')}
    </table>
    ` : ''}

    ${alerts && alerts.length > 0 ? `
    <h2>🚨 Security Alerts (${alerts.length})</h2>
    ${alerts.map((alert, index) => `
    <div class="alert ${alert.severity}">
      <h3 style="margin: 0 0 10px 0; color: #333;">
        ${alert.severity === 'critical' ? '🔴' : alert.severity === 'error' ? '🟠' : '🟡'} 
        Alert #${index + 1}: ${alert.rule}
      </h3>
      <p style="margin: 5px 0;"><strong>Message:</strong> ${alert.message}</p>
      <p style="margin: 5px 0;"><strong>Severity:</strong> ${alert.severity.toUpperCase()}</p>
      <p style="margin: 5px 0;"><strong>Count:</strong> ${alert.count} events in ${alert.timeWindow} seconds</p>
      <p style="margin: 5px 0;"><strong>Time:</strong> ${alert.timestamp}</p>
      ${alert.groupBy ? `<p style="margin: 5px 0;"><strong>Grouped By:</strong> ${alert.groupBy.field} = ${alert.groupBy.value || 'N/A'}</p>` : ''}
      ${alert.sample ? `
      <details style="margin-top: 10px;">
        <summary style="cursor: pointer; font-weight: bold;">📄 View Sample Log Entry</summary>
        <div style="background: #f8f9fa; padding: 10px; margin-top: 10px; border-radius: 4px; font-family: 'Courier New', monospace; font-size: 12px;">
          <pre style="margin: 0; white-space: pre-wrap; word-wrap: break-word;">${alert.sample.raw || alert.sample.message}</pre>
          ${alert.sample.ip ? `<p style="margin: 5px 0;"><strong>Source IP:</strong> ${alert.sample.ip}</p>` : ''}
          ${alert.sample.user ? `<p style="margin: 5px 0;"><strong>User:</strong> ${alert.sample.user}</p>` : ''}
          ${alert.sample.authType ? `<p style="margin: 5px 0;"><strong>Auth Type:</strong> ${alert.sample.authType}</p>` : ''}
        </div>
      </details>
      ` : ''}
    </div>
    `).join('')}
    ` : ''}

    <div class="footer">
      <p>Generated by LogWatch CLI</p>
    </div>
  </div>
</body>
</html>`;
  }

  save(content, format = 'txt') {
    this.ensureReportDir();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `report-${timestamp}.${format}`;
    const filepath = path.join(this.reportDir, filename);

    fs.writeFileSync(filepath, content, 'utf8');

    return filepath;
  }

  saveReport(stats, alerts, format = 'txt') {
    let content;

    switch (format) {
      case 'json':
        content = this.generateJSONReport(stats, alerts);
        break;
      case 'html':
        content = this.generateHTMLReport(stats, alerts);
        break;
      default:
        content = this.generateTextReport(stats, alerts);
    }

    return this.save(content, format);
  }
}
