const { ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// State
let currentFile = null;
let analysisResults = null;

// DOM Elements
const dropZone = document.getElementById('dropZone');
const analysisView = document.getElementById('analysisView');
const resultsView = document.getElementById('resultsView');
const selectFileBtn = document.getElementById('selectFileBtn');
const exportReportBtn = document.getElementById('exportReportBtn');
const statusText = document.getElementById('statusText');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');

// Event Listeners
selectFileBtn.addEventListener('click', async () => {
  const filePath = await ipcRenderer.invoke('select-log-file');
  if (filePath) {
    analyzeFile(filePath);
  }
});

exportReportBtn.addEventListener('click', async () => {
  if (!analysisResults) return;
  
  const filePath = await ipcRenderer.invoke('save-report', '', 'html');
  if (filePath) {
    saveReport(filePath);
  }
});

// Drag & Drop
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    analyzeFile(files[0].path);
  }
});

dropZone.addEventListener('click', () => {
  selectFileBtn.click();
});

// Tabs
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const tabName = tab.dataset.tab;
    
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(`${tabName}Tab`).classList.add('active');
  });
});

// Analyze File
async function analyzeFile(filePath) {
  try {
    currentFile = filePath;
    
    // Show analysis view
    dropZone.classList.add('hidden');
    analysisView.classList.remove('hidden');
    resultsView.classList.add('hidden');
    
    statusText.textContent = 'Analyzing...';
    updateProgress(0, 'Starting analysis...');
    
    // Update file info
    updateFileInfo(filePath);
    
    // Get app directory
    const appDir = path.join(__dirname, '..');
    const cliScript = path.join(appDir, 'src', 'cli.js');
    
    // Create temp report path
    const tempReport = path.join(appDir, 'reports', `temp-${Date.now()}.json`);
    
    updateProgress(10, 'Initializing analyzer...');
    
    // Run CLI analysis
    const nodeProcess = spawn('node', [
      cliScript,
      'analyze',
      filePath,
      '-f',
      'json',
      '-o',
      tempReport
    ], {
      cwd: appDir
    });
    
    let output = '';
    let errorOutput = '';
    
    nodeProcess.stdout.on('data', (data) => {
      output += data.toString();
      console.log('stdout:', data.toString());
      
      // Update progress based on output
      if (data.toString().includes('Processed')) {
        updateProgress(80, 'Processing complete...');
      }
    });
    
    nodeProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.error('stderr:', data.toString());
    });
    
    nodeProcess.on('close', async (code) => {
      console.log('Process closed with code:', code);
      console.log('Looking for report at:', tempReport);
      
      if (code === 0) {
        updateProgress(100, 'Loading results...');
        
        // Wait for file to be written
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Load results from temp file
        try {
          if (!fs.existsSync(tempReport)) {
            console.error('Report file not found:', tempReport);
            throw new Error('Report file not generated');
          }
          
          const reportContent = fs.readFileSync(tempReport, 'utf-8');
          console.log('Report content:', reportContent.substring(0, 200));
          
          const data = JSON.parse(reportContent);
          
          analysisResults = {
            stats: data.summary,
            alerts: data.alerts
          };
          
          console.log('Analysis results:', analysisResults);
          
          // Delete temp file
          try {
            fs.unlinkSync(tempReport);
          } catch (e) {
            console.warn('Could not delete temp file:', e);
          }
          
          // Show results
          displayResults(analysisResults.stats, analysisResults.alerts);
          
          statusText.textContent = `Analysis complete - ${analysisResults.alerts.length} alerts found`;
          exportReportBtn.disabled = false;
        } catch (error) {
          console.error('Error reading report:', error);
          alert(`Failed to read analysis results:\n${error.message}\n\nCheck console for details.`);
          
          // Reset to drop zone
          dropZone.classList.remove('hidden');
          analysisView.classList.add('hidden');
        }
      } else {
        console.error('Process failed with output:', output);
        console.error('Process failed with error:', errorOutput);
        throw new Error(`Analysis failed with code ${code}\n${errorOutput}`);
      }
    });
    
    // Simulate progress
    let progress = 20;
    const progressInterval = setInterval(() => {
      if (progress < 70) {
        progress += 10;
        updateProgress(progress, 'Analyzing logs...');
      }
    }, 500);
    
    nodeProcess.on('close', () => {
      clearInterval(progressInterval);
    });
    
  } catch (error) {
    console.error('Analysis error:', error);
    statusText.textContent = `Error: ${error.message}`;
    alert(`Error analyzing file:\n${error.message}`);
    
    // Reset to drop zone
    dropZone.classList.remove('hidden');
    analysisView.classList.add('hidden');
    resultsView.classList.add('hidden');
  }
}

// Update Progress
function updateProgress(percent, text) {
  progressFill.style.width = `${percent}%`;
  progressText.textContent = text;
}

// Update File Info
function updateFileInfo(filePath) {
  const stats = fs.statSync(filePath);
  const fileSize = (stats.size / 1024).toFixed(2);
  
  const fileInfo = document.getElementById('fileInfo');
  fileInfo.classList.remove('empty');
  fileInfo.innerHTML = `
    <div class="file-name">${path.basename(filePath)}</div>
    <div class="file-detail">📁 ${path.dirname(filePath)}</div>
    <div class="file-detail">💾 ${fileSize} KB</div>
    <div class="file-detail">📅 ${new Date(stats.mtime).toLocaleString()}</div>
  `;
}

// Display Results
function displayResults(stats, alerts) {
  analysisView.classList.add('hidden');
  resultsView.classList.remove('hidden');
  
  updateStats(stats, alerts);
  displayAlerts(alerts);
  displayTopIPs(stats);
  displayLogPreview();
  displayDetailsTab(stats);
  displayChartsTab(alerts, stats);
}

// Update Stats Cards
function updateStats(stats, alerts) {
  const statsContainer = document.getElementById('stats');
  statsContainer.classList.remove('empty');
  
  const statCards = statsContainer.querySelectorAll('.stat-card');
  statCards[0].querySelector('.stat-value').textContent = stats.total || 0;
  statCards[1].querySelector('.stat-value').textContent = (stats.byLevel && stats.byLevel.error) || 0;
  statCards[2].querySelector('.stat-value').textContent = (stats.byLevel && stats.byLevel.warning) || 0;
  statCards[3].querySelector('.stat-value').textContent = alerts.length;
}

// Display Alerts
function displayAlerts(alerts) {
  const alertsList = document.getElementById('alertsList');
  
  if (alerts.length === 0) {
    alertsList.innerHTML = '<p class="placeholder">✅ No security alerts found</p>';
    return;
  }
  
  alertsList.innerHTML = '';
  
  alerts.forEach((alert, index) => {
    const alertCard = document.createElement('div');
    alertCard.className = `alert-card ${alert.severity}`;
    
    const icon = alert.severity === 'critical' ? '🔴' : 
                 alert.severity === 'error' ? '🟠' : '🟡';
    
    alertCard.innerHTML = `
      <div class="alert-header">
        <div class="alert-title">
          ${icon} ${alert.rule}
        </div>
        <span class="alert-badge ${alert.severity}">${alert.severity}</span>
      </div>
      <div class="alert-message">${alert.message}</div>
      <div class="alert-details">
        <div class="alert-detail">
          <span class="alert-detail-label">Count</span>
          <span>${alert.count} events</span>
        </div>
        <div class="alert-detail">
          <span class="alert-detail-label">Time Window</span>
          <span>${alert.timeWindow} seconds</span>
        </div>
        <div class="alert-detail">
          <span class="alert-detail-label">Time</span>
          <span>${new Date(alert.timestamp).toLocaleString()}</span>
        </div>
        ${alert.groupBy ? `
        <div class="alert-detail">
          <span class="alert-detail-label">Grouped By</span>
          <span>${alert.groupBy.field}: ${alert.groupBy.value || 'N/A'}</span>
        </div>
        ` : ''}
      </div>
      ${alert.sample && alert.sample.raw ? `
      <div class="alert-log-sample">
        ${escapeHtml(alert.sample.raw.substring(0, 200))}${alert.sample.raw.length > 200 ? '...' : ''}
      </div>
      ` : ''}
    `;
    
    alertsList.appendChild(alertCard);
  });
}

// Display Top IPs
function displayTopIPs(stats) {
  const topIPsContainer = document.getElementById('topIPs');
  
  if (!stats.topIPs || stats.topIPs.length === 0) {
    topIPsContainer.innerHTML = '<p class="placeholder">No IP data</p>';
    return;
  }
  
  topIPsContainer.classList.remove('empty');
  topIPsContainer.innerHTML = '';
  
  stats.topIPs.slice(0, 10).forEach(({ key, value }) => {
    const isThreat = analysisResults.alerts.some(a => 
      a.groupBy && a.groupBy.value === key
    );
    
    const item = document.createElement('div');
    item.className = `list-item${isThreat ? ' threat' : ''}`;
    item.innerHTML = `
      <span>${isThreat ? '⚠️ ' : ''}${key}</span>
      <span>${value}</span>
    `;
    topIPsContainer.appendChild(item);
  });
}

// Display Log Preview
function displayLogPreview() {
  const logPreview = document.getElementById('logPreview');
  
  try {
    const content = fs.readFileSync(currentFile, 'utf-8');
    const lines = content.split('\n').slice(0, 50);
    
    logPreview.innerHTML = lines.map(line => {
      const level = line.toLowerCase().includes('error') ? 'error' :
                   line.toLowerCase().includes('warn') ? 'warning' : '';
      return `<div class="log-line ${level}">${escapeHtml(line)}</div>`;
    }).join('');
  } catch (error) {
    logPreview.innerHTML = '<p class="placeholder">Could not load preview</p>';
  }
}

// Display Details Tab
function displayDetailsTab(stats) {
  const levelsChart = document.getElementById('levelsChart');
  const sourcesChart = document.getElementById('sourcesChart');
  
  // Log Levels Chart
  if (stats.byLevel && Object.keys(stats.byLevel).length > 0) {
    levelsChart.innerHTML = '';
    const maxCount = Math.max(...Object.values(stats.byLevel));
    
    Object.entries(stats.byLevel).forEach(([level, count]) => {
      const percentage = (count / stats.total * 100).toFixed(1);
      const barWidth = (count / maxCount * 100);
      
      const levelColor = level === 'error' ? '#ff6b6b' :
                        level === 'warning' ? '#ffc107' :
                        level === 'critical' ? '#dc3545' : '#667eea';
      
      const barDiv = document.createElement('div');
      barDiv.style.marginBottom = '15px';
      barDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
          <span style="font-weight: 600; text-transform: uppercase;">${level}</span>
          <span style="color: #666;">${count} (${percentage}%)</span>
        </div>
        <div style="background: #e0e0e0; height: 8px; border-radius: 4px; overflow: hidden;">
          <div style="background: ${levelColor}; height: 100%; width: ${barWidth}%; transition: width 0.3s;"></div>
        </div>
      `;
      levelsChart.appendChild(barDiv);
    });
  } else {
    levelsChart.innerHTML = '<p style="color: #999;">No data available</p>';
  }
  
  // Log Sources Chart
  if (stats.bySource && Object.keys(stats.bySource).length > 0) {
    sourcesChart.innerHTML = '';
    const maxCount = Math.max(...Object.values(stats.bySource));
    
    Object.entries(stats.bySource).forEach(([source, count]) => {
      const percentage = (count / stats.total * 100).toFixed(1);
      const barWidth = (count / maxCount * 100);
      
      const barDiv = document.createElement('div');
      barDiv.style.marginBottom = '15px';
      barDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
          <span style="font-weight: 600;">${source}</span>
          <span style="color: #666;">${count} logs (${percentage}%)</span>
        </div>
        <div style="background: #e0e0e0; height: 8px; border-radius: 4px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); height: 100%; width: ${barWidth}%; transition: width 0.3s;"></div>
        </div>
      `;
      sourcesChart.appendChild(barDiv);
    });
  } else {
    sourcesChart.innerHTML = '<p style="color: #999;">No data available</p>';
  }
}

// Display Charts Tab
function displayChartsTab(alerts, stats) {
  const chartContainer = document.getElementById('chartTab');
  
  // Clear existing content
  chartContainer.innerHTML = '';
  
  // Create charts container
  const chartsDiv = document.createElement('div');
  chartsDiv.style.padding = '20px';
  
  // Alert Severity Distribution
  const severityDiv = document.createElement('div');
  severityDiv.style.marginBottom = '40px';
  severityDiv.innerHTML = '<h3 style="margin-bottom: 20px;">🚨 Alert Severity Distribution</h3>';
  
  const severityCounts = {
    critical: alerts.filter(a => a.severity === 'critical').length,
    error: alerts.filter(a => a.severity === 'error').length,
    warning: alerts.filter(a => a.severity === 'warning').length
  };
  
  const total = alerts.length;
  const maxCount = Math.max(...Object.values(severityCounts));
  
  Object.entries(severityCounts).forEach(([severity, count]) => {
    if (count > 0) {
      const percentage = (count / total * 100).toFixed(1);
      const barWidth = (count / maxCount * 100);
      
      const color = severity === 'critical' ? '#dc3545' :
                   severity === 'error' ? '#ff6b6b' : '#ffc107';
      
      const icon = severity === 'critical' ? '🔴' :
                  severity === 'error' ? '🟠' : '🟡';
      
      const barDiv = document.createElement('div');
      barDiv.style.marginBottom = '20px';
      barDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-weight: 600; font-size: 14px;">
            ${icon} ${severity.toUpperCase()}
          </span>
          <span style="color: #666; font-size: 14px;">${count} alerts (${percentage}%)</span>
        </div>
        <div style="background: #f0f0f0; height: 30px; border-radius: 8px; overflow: hidden; position: relative;">
          <div style="background: ${color}; height: 100%; width: ${barWidth}%; transition: width 0.5s ease; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">
            ${count > 0 ? count : ''}
          </div>
        </div>
      `;
      severityDiv.appendChild(barDiv);
    }
  });
  
  chartsDiv.appendChild(severityDiv);
  
  // Alert Types Distribution
  const typesDiv = document.createElement('div');
  typesDiv.style.marginBottom = '40px';
  typesDiv.innerHTML = '<h3 style="margin-bottom: 20px;">📋 Alert Types</h3>';
  
  const alertTypes = {};
  alerts.forEach(alert => {
    const type = alert.rule || 'Unknown';
    alertTypes[type] = (alertTypes[type] || 0) + 1;
  });
  
  const sortedTypes = Object.entries(alertTypes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  if (sortedTypes.length > 0) {
    const maxTypeCount = Math.max(...sortedTypes.map(([, count]) => count));
    
    sortedTypes.forEach(([type, count]) => {
      const barWidth = (count / maxTypeCount * 100);
      
      const barDiv = document.createElement('div');
      barDiv.style.marginBottom = '15px';
      barDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
          <span style="font-size: 13px; font-weight: 500; max-width: 70%;">
            ${escapeHtml(type)}
          </span>
          <span style="color: #666; font-size: 13px;">${count}</span>
        </div>
        <div style="background: #e0e0e0; height: 10px; border-radius: 5px; overflow: hidden;">
          <div style="background: linear-gradient(90deg, #667eea 0%, #764ba2 100%); height: 100%; width: ${barWidth}%; transition: width 0.5s ease;"></div>
        </div>
      `;
      typesDiv.appendChild(barDiv);
    });
  } else {
    typesDiv.innerHTML += '<p style="color: #999;">No alerts to display</p>';
  }
  
  chartsDiv.appendChild(typesDiv);
  
  // Timeline - Alerts over time (if we have timestamps)
  const timelineDiv = document.createElement('div');
  timelineDiv.innerHTML = '<h3 style="margin-bottom: 20px;">⏰ Alert Timeline</h3>';
  
  if (alerts.length > 0) {
    const alertsByTime = alerts.map(a => ({
      time: new Date(a.timestamp).toLocaleTimeString(),
      severity: a.severity
    }));
    
    const timelineHTML = alertsByTime.slice(0, 15).map((alert, index) => {
      const icon = alert.severity === 'critical' ? '🔴' :
                  alert.severity === 'error' ? '🟠' : '🟡';
      
      return `
        <div style="display: flex; align-items: center; padding: 10px; background: #f8f9fa; margin-bottom: 8px; border-radius: 6px; border-left: 3px solid ${
          alert.severity === 'critical' ? '#dc3545' :
          alert.severity === 'error' ? '#ff6b6b' : '#ffc107'
        };">
          <span style="margin-right: 10px; font-size: 16px;">${icon}</span>
          <span style="font-size: 13px; color: #666;">${alert.time}</span>
        </div>
      `;
    }).join('');
    
    timelineDiv.innerHTML += timelineHTML;
    
    if (alerts.length > 15) {
      timelineDiv.innerHTML += `<p style="text-align: center; color: #999; font-size: 12px; margin-top: 10px;">... and ${alerts.length - 15} more alerts</p>`;
    }
  } else {
    timelineDiv.innerHTML += '<p style="color: #999;">No timeline data</p>';
  }
  
  chartsDiv.appendChild(timelineDiv);
  chartContainer.appendChild(chartsDiv);
}

// Save Report
function saveReport(filePath) {
  if (!analysisResults) return;
  
  const appDir = path.join(__dirname, '..');
  
  // Copy the HTML report
  const { spawn } = require('child_process');
  const nodeProcess = spawn('node', [
    path.join(appDir, 'src', 'cli.js'),
    'analyze',
    currentFile,
    '-f',
    'html',
    '-o',
    filePath
  ], {
    cwd: appDir
  });
  
  nodeProcess.on('close', (code) => {
    if (code === 0) {
      statusText.textContent = `Report saved: ${path.basename(filePath)}`;
      alert(`Report saved successfully!\n${filePath}`);
      
      // Open the report
      require('electron').shell.openPath(filePath);
    } else {
      alert('Failed to save report');
    }
  });
}

// Utility Functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initial status
statusText.textContent = 'Ready - Select or drop a log file to analyze';
console.log('Renderer initialized');
