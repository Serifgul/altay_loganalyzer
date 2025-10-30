export class RuleEngine {
  constructor(rules = []) {
    this.counters = new Map();
    this.windowData = new Map();
    this.alertHistory = [];
    this.rules = rules.length > 0 ? rules.map(rule => this.validateRule(rule)) : [];
  }

  loadRules(rules) {
    this.rules = rules.map(rule => this.validateRule(rule));
  }

  validateRule(rule) {
    if (!rule.name || !rule.condition) {
      throw new Error('Rule must have name and condition');
    }

    const defaultRule = {
      enabled: true,
      severity: 'warning',
      timeWindow: 60,
      threshold: 1,
      action: 'log',
      ...rule
    };

    return defaultRule;
  }

  evaluate(logEntry) {
    const triggeredAlerts = [];

    for (const rule of this.rules) {
      if (!rule.enabled) continue;

      if (this.matchCondition(rule.condition, logEntry)) {
        const alert = this.checkThreshold(rule, logEntry);
        if (alert) {
          triggeredAlerts.push(alert);
          this.executeAction(rule, logEntry, alert);
        }
      }
    }

    return triggeredAlerts;
  }

  matchCondition(condition, logEntry) {
    if (condition.level && logEntry.level !== condition.level) {
      return false;
    }

    if (condition.levels && !condition.levels.includes(logEntry.level)) {
      return false;
    }

    if (condition.source && logEntry.source !== condition.source) {
      return false;
    }

    if (condition.pattern) {
      const regex = new RegExp(condition.pattern, 'i');
      if (!regex.test(logEntry.message)) {
        return false;
      }
    }

    if (condition.status && logEntry.status !== condition.status) {
      return false;
    }

    if (condition.statusRange) {
      const { min, max } = condition.statusRange;
      if (logEntry.status < min || logEntry.status > max) {
        return false;
      }
    }

    if (condition.field && condition.value) {
      if (logEntry[condition.field] !== condition.value) {
        return false;
      }
    }

    return true;
  }

  checkThreshold(rule, logEntry) {
    const now = Date.now();
    const windowMs = rule.timeWindow * 1000;
    
    // Create rule key with groupBy field if specified
    let ruleKey = rule.name;
    if (rule.groupBy && logEntry[rule.groupBy]) {
      ruleKey = `${rule.name}_${rule.groupBy}_${logEntry[rule.groupBy]}`;
    }

    if (!this.windowData.has(ruleKey)) {
      this.windowData.set(ruleKey, []);
    }

    const events = this.windowData.get(ruleKey);
    events.push({ timestamp: now, entry: logEntry });

    const cutoff = now - windowMs;
    const recentEvents = events.filter(e => e.timestamp > cutoff);
    this.windowData.set(ruleKey, recentEvents);

    if (recentEvents.length >= rule.threshold) {
      const alert = {
        rule: rule.name,
        severity: rule.severity,
        message: rule.message || `Rule "${rule.name}" triggered`,
        count: recentEvents.length,
        timeWindow: rule.timeWindow,
        timestamp: new Date().toISOString(),
        sample: logEntry,
        groupBy: rule.groupBy ? {
          field: rule.groupBy,
          value: logEntry[rule.groupBy]
        } : null
      };

      this.alertHistory.push(alert);
      this.windowData.set(ruleKey, []);

      return alert;
    }

    return null;
  }

  executeAction(rule, logEntry, alert) {
    // Enhanced alert message with groupBy info
    let alertMessage = `[ALERT] ${alert.severity.toUpperCase()}: ${alert.message}`;
    if (alert.groupBy) {
      alertMessage += ` (${alert.groupBy.field}: ${alert.groupBy.value})`;
    }
    alertMessage += ` [Count: ${alert.count}]`;
    
    switch (rule.action) {
      case 'log':
        console.log(alertMessage);
        break;
      case 'email':
        console.log(`[EMAIL ALERT] Would send email: ${alert.message}`);
        break;
      case 'webhook':
        console.log(`[WEBHOOK ALERT] Would call webhook: ${alert.message}`);
        break;
      default:
        console.log(alertMessage);
    }
  }

  getAlertHistory(limit = 100) {
    return this.alertHistory.slice(-limit);
  }

  reset() {
    this.counters.clear();
    this.windowData.clear();
    this.alertHistory = [];
  }
}
