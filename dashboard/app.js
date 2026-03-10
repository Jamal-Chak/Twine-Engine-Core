/* =============================================
   TwineEngine Dashboard — app.js
   ============================================= */

// Layer color map
const LAYER_COLORS = {
    core: { bg: '#7c3aed', glow: 'rgba(124,58,237,0.6)' },
    cli: { bg: '#3b82f6', glow: 'rgba(59,130,246,0.6)' },
    graph: { bg: '#06b6d4', glow: 'rgba(6,182,212,0.6)' },
    analysis: { bg: '#10b981', glow: 'rgba(16,185,129,0.6)' },
    interfaces: { bg: '#f59e0b', glow: 'rgba(245,158,11,0.6)' },
    server: { bg: '#ec4899', glow: 'rgba(236,72,153,0.6)' },
    rules: { bg: '#a78bfa', glow: 'rgba(167,139,250,0.6)' },
    default: { bg: '#475569', glow: 'rgba(71,85,105,0.4)' },
};

const RULE_ICONS = {
    NoCircularDependency: '🔄',
    NoOrphanFiles: '🗑️',
    MaxDependencyDepth: '📏',
    NoCrossLayer: '🔒',
    CustomPluginRule: '🔌',
};

let graphData = null;
let d3Zoom = null;
let d3Svg = null;
let currentResults = null;

/* ============ UTILS ============ */
function logError(msg, err) {
    console.error(msg, err);
    const debugOverlay = document.getElementById('debug-overlay');
    const debugError = document.getElementById('debug-error');
    if (debugOverlay && debugError) {
        debugOverlay.style.display = 'block';
        debugError.textContent = `${msg}: ${err?.message || err || 'Unknown error'}`;
    }
    showToast(`❌ ${msg}`, 'error');
}

let loaderTimeout = null;
function showLoader(message) {
    console.log('Loader Show:', message);
    const loader = document.getElementById('loading-overlay');
    const msg = document.getElementById('loader-message');
    if (loader && msg) {
        msg.textContent = message || 'Analyzing project...';
        loader.classList.add('active');
    }

    if (loaderTimeout) clearTimeout(loaderTimeout);
    loaderTimeout = setTimeout(() => {
        hideLoader();
        showToast('⚠️ Analysis is taking longer than expected...', 'warn');
    }, 30000);
}

function hideLoader() {
    console.log('Loader Hide');
    const loader = document.getElementById('loading-overlay');
    if (loader) {
        loader.classList.remove('active');
    }
    if (loaderTimeout) clearTimeout(loaderTimeout);
}

/* ============ SCAN ============ */
let isScanning = false;
async function runScan() {
    if (isScanning) return;
    isScanning = true;

    const btn = document.getElementById('scan-btn');
    const icon = document.getElementById('scan-icon');

    if (btn) {
        btn.classList.add('scanning');
        btn.disabled = true;
    }
    if (icon) icon.textContent = '↻';

    showLoader('🧵 Analyzing project architecture...');

    try {
        const response = await fetch('/api/scan');
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.details || err.error || `HTTP error! status: ${response.status}`);
        }

        const scanRes = await response.json();
        console.log('Scan data received:', scanRes);
        
        const { result, graph, tier } = scanRes;
        
        if (!graph || !result) {
            throw new Error('Invalid data received from server');
        }

        currentResults = result;
        graphData = graph;

        updateStats(scanRes, graph);
        updateHealthGauge(scanRes);
        if (result && result.results) {
            updateRuleCards(result.results);
            updateViolationsTab(result.results);
        }

        updateLicenseStatus(tier || 'FREE');
        buildGraph(graph);
        
        // Only refresh trend chart if it exists in the DOM
        const trendCanvas = document.getElementById('trend-chart');
        if (trendCanvas) {
            refreshTrendChart();
        }

        if (tier === 'PRO') {
            syncResultsToCloud(scanRes, graph);
        }

        const ts = new Date().toLocaleTimeString();
        const lastScanEl = document.getElementById('last-scan');
        if (lastScanEl) lastScanEl.textContent = `Last scan: ${ts}`;
        showToast(result.passed ? '✅ Architecture looks great!' : `⚠ ${result.summary.totalViolations} violation(s) found`);
    } catch (e) {
        logError('Scan failed', e);
    } finally {
        isScanning = false;
        if (btn) {
            btn.classList.remove('scanning');
            btn.disabled = false;
        }
        if (icon) icon.textContent = '▶';
        hideLoader();
    }
}

/* ============ STATS ROW ============ */
function updateLicenseStatus(tier) {
    const header = document.querySelector('.header-right');
    let badge = document.getElementById('license-badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.id = 'license-badge';
        header.prepend(badge);
    }

    badge.className = `badge ${tier === 'PRO' ? 'badge-pro' : 'badge-free'}`;
    badge.textContent = tier === 'PRO' ? 'PRO' : 'FREE';

    const upgradeBtn = document.getElementById('upgrade-btn');
    if (tier === 'PRO') {
        if (upgradeBtn) upgradeBtn.style.display = 'none';
    } else {
        if (upgradeBtn) upgradeBtn.style.display = 'flex';
    }
}

function updateStats(check, graph) {
    animateNumber('stat-files-val', graph.nodes.length);
    animateNumber('stat-deps-val', graph.edges.length);
    animateNumber('stat-cache-val', check.cacheHits ?? 0, v => `${v}/${check.totalFiles ?? graph.nodes.length}`);
    setText('stat-time-val', `${check.serverDurationMs ?? check.totalDurationMs}ms`);
    animateNumber('stat-cycles-val', graph.cycles.length);
    
    // Cloud Status
    const cloudVal = document.getElementById('stat-cloud-val');
    if (check.tier === 'PRO') {
        cloudVal.textContent = 'Synced';
        cloudVal.style.color = '#10b981';
    } else {
        cloudVal.textContent = 'Offline';
        cloudVal.style.color = '#94a3b8';
    }
}

async function importProject() {
    const url = prompt("🔗 Enter GitHub Repository URL to import:");
    if (!url) return;

    showLoader('📥 Cloning repository...');
    try {
        const res = await fetch('/api/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        }).then(r => r.json());

        if (res.error) {
            showToast(`❌ ${res.error}`, 'error');
            hideLoader();
            return;
        }

        showLoader('🔍 Scanning files...');
        
        // Update Project Name in UI immediately
        if (res.projectName) {
            const nameEl = document.getElementById('project-name');
            nameEl.textContent = res.projectName;
            nameEl.style.color = '#7c3aed';
        }

        showToast(`✅ ${res.message}`);
        
        // Re-scan automatically after switching project
        // runScan will handle its own loader messages
        runScan();
    } catch (e) {
        showToast('❌ Import failed');
        console.error(e);
        hideLoader();
    }
}

async function syncResultsToCloud(results, graph) {
    try {
        const res = await fetch('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ results, scoring: results.scoring, graph })
        }).then(r => r.json());

        if (res.success) {
            console.log('☁️ Synced to Twine Cloud:', res.syncId);
        }
    } catch (e) {
        console.warn('Failed to sync to cloud:', e);
    }
}

// Add event listener for import button
document.addEventListener('DOMContentLoaded', () => {
    const importBtn = document.getElementById('import-btn');
    if (importBtn) {
        importBtn.addEventListener('click', importProject);
    }
});

/* ============ HEALTH GAUGE ============ */
function updateHealthGauge(check) {
    const score = check.scoring?.score ?? 0;
    const result = check.result;

    const arc = document.getElementById('gauge-arc');
    const pct = document.getElementById('gauge-pct');
    const status = document.getElementById('health-status');
    const deltaEl = document.getElementById('health-delta');
    const circumference = 2 * Math.PI * 80;

    const offset = circumference - (score / 100) * circumference;
    arc.style.strokeDasharray = circumference;
    arc.style.strokeDashoffset = offset;

    const color = score >= 90 ? '#10b981' : score >= 75 ? '#f59e0b' : '#ef4444';
    arc.style.stroke = color;

    pct.textContent = `${score}%`;
    pct.style.fill = color;

    if (result) {
        status.textContent = result.passed ? '✅ All rules passing' : `⚠ ${result.summary.failedRules.join(', ')} failing`;
        status.className = 'health-status ' + (result.passed ? 'pass' : 'fail');
    }

    // Update Delta
    if (check.scoreDelta !== undefined) {
        const isUp = check.scoreDelta > 0;
        const isDown = check.scoreDelta < 0;
        const sign = isUp ? '▲' : (isDown ? '▼' : '▬');
        deltaEl.innerHTML = `<span class="${isUp ? 'delta-up' : (isDown ? 'delta-down' : '')}">${sign} ${Math.abs(check.scoreDelta)} pts from last scan</span>`;
    }
}

let trendChart = null;
async function refreshTrendChart() {
    try {
        const response = await fetch('/api/history');
        if (!response.ok) {
            if (response.status === 403) {
                console.log('Trend tracking is a Pro feature.');
            } else {
                console.warn(`Failed to fetch history: ${response.status}`);
            }
            return;
        }

        const history = await response.json();
        
        // Check if Chart.js is available
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js not loaded. Skipping trend chart.');
            return;
        }

        // Ensure history is an array and not an error object
        if (!Array.isArray(history) || history.length === 0) {
            return;
        }

        // Take last 10 scans, reverse for chronological order
        const data = history.slice(0, 10).reverse();
        const labels = data.map(d => new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        const scores = data.map(d => d.score);
        const violations = data.map(d => d.violationCount);

        const ctx = document.getElementById('trend-chart').getContext('2d');

        if (trendChart) {
            trendChart.data.labels = labels;
            trendChart.data.datasets[0].data = scores;
            trendChart.data.datasets[1].data = violations;
            trendChart.update();
        } else {
            trendChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Health Score',
                            data: scores,
                            borderColor: '#7c3aed',
                            backgroundColor: 'rgba(124, 58, 237, 0.1)',
                            fill: true,
                            tension: 0.4,
                            yAxisID: 'y'
                        },
                        {
                            label: 'Violations',
                            data: violations,
                            borderColor: '#f87171',
                            borderDash: [5, 5],
                            tension: 0.4,
                            yAxisID: 'y1'
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true, max: 100,
                            grid: { color: 'rgba(255,255,255,0.05)' },
                            ticks: { color: '#94a3b8' }
                        },
                        y1: {
                            position: 'right', beginAtZero: true,
                            grid: { display: false },
                            ticks: { color: '#f87171' }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: '#94a3b8' }
                        }
                    },
                    plugins: {
                        legend: { display: false }
                    }
                }
            });
        }
    } catch (e) {
        console.error('Failed to load trend chart:', e);
    }
}

/* ============ RULE CARDS ============ */
function updateRuleCards(results) {
    const list = document.getElementById('rules-list');
    list.innerHTML = '';

    results.forEach(r => {
        const cls = r.passed ? 'pass' : (r.severity === 'warning' ? 'warn' : 'fail');
        const icon = RULE_ICONS[r.ruleName] || '📋';
        const vcls = r.violations.length === 0 ? 'zero' : 'nonzero';
        const vtext = r.violations.length === 0 ? '0 violations' : `${r.violations.length} violation${r.violations.length > 1 ? 's' : ''}`;

        list.innerHTML += `
      <div class="rule-card ${cls}">
        <div class="rule-left">
          <span class="rule-icon">${icon}</span>
          <div>
            <div class="rule-name">${r.ruleName}</div>
            <div class="rule-desc">${r.meta?.description || ''}</div>
          </div>
        </div>
        <div class="rule-right">
          <span class="rule-violations ${vcls}">${vtext}</span>
          <span class="rule-timing">${r.durationMs}ms</span>
        </div>
      </div>`;
    });
}

/* ============ VIOLATIONS TAB ============ */
function updateViolationsTab(results) {
    const container = document.getElementById('violations-list');
    const badge = document.getElementById('violation-count-badge');
    const allViolations = results.flatMap(r => r.violations.map(v => ({ ...v, ruleName: r.ruleName, severity: r.severity })));

    const total = allViolations.length;
    badge.textContent = total === 0 ? '0 violations' : `${total} violation${total > 1 ? 's' : ''}`;
    badge.className = 'badge ' + (total === 0 ? 'badge-ok' : 'badge-warn');

    if (total === 0) {
        container.innerHTML = `<div class="no-violations"><span>✅</span><p>No violations found — architecture is clean!</p></div>`;
        return;
    }

    container.innerHTML = '';
    results.filter(r => r.violations.length > 0).forEach(r => {
        const isWarn = r.severity === 'warning';
        const id = `group-${r.ruleName}`;
        const div = document.createElement('div');
        div.className = 'violation-group';
        div.innerHTML = `
      <div class="violation-group-header ${isWarn ? 'warn-header' : ''}" onclick="toggleGroup('${id}')">
        <span class="violation-rule-name">${RULE_ICONS[r.ruleName] || '📋'} ${r.ruleName}</span>
        <span style="display:flex;align-items:center;gap:10px">
          <span class="violation-count ${isWarn ? 'warn' : ''}">${r.violations.length} violation${r.violations.length > 1 ? 's' : ''}</span>
          <span class="violation-chevron" id="chevron-${id}">▶</span>
        </span>
      </div>
      <div class="violation-items" id="${id}">
        ${r.violations.map(v => `
          <div class="violation-item">
            <div class="violation-file">${v.node}</div>
            <div class="violation-reason">${v.reason}</div>
            ${v.suggestion ? `<div class="violation-suggestion">💡 <b>Suggestion:</b> ${v.suggestion}</div>` : ''}
          </div>`).join('')}
      </div>`;
        container.appendChild(div);
    });
}

function toggleGroup(id) {
    const items = document.getElementById(id);
    const chevron = document.getElementById(`chevron-${id}`);
    items.classList.toggle('open');
    chevron.classList.toggle('open');
}

/* ============ D3 GRAPH ============ */
function getLayer(filePath) {
    const parts = filePath.replace(/\\/g, '/').split('/');
    for (const layer of Object.keys(LAYER_COLORS)) {
        if (parts.includes(layer)) return layer;
    }
    return 'default';
}

function getNodeLabel(filePath) {
    const parts = filePath.replace(/\\/g, '/').split('/');
    return parts[parts.length - 1].replace(/\.(ts|js|tsx|jsx)$/, '');
}

function buildGraph(graphRes) {
    const container = document.getElementById('graph-container');
    container.innerHTML = '';

    const W = container.clientWidth || 900;
    const H = container.clientHeight || 500;

    const nodes = graphRes.nodes.map(n => ({ id: n.id, layer: getLayer(n.id), label: getNodeLabel(n.id) }));
    const nodeIds = new Set(nodes.map(n => n.id));
    const links = graphRes.edges
        .filter(e => nodeIds.has(e.from) && nodeIds.has(e.to))
        .map(e => ({ source: e.from, target: e.to }));

    const cycleNodes = new Set(graphRes.cycles.flat());

    // Build legend
    const layers = [...new Set(nodes.map(n => n.layer))];
    const legend = document.getElementById('graph-legend');
    legend.innerHTML = layers.map(l => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${LAYER_COLORS[l]?.bg || '#475569'}"></div>
      <span>${l}</span>
    </div>`).join('');

    const svg = d3.select(container).append('svg')
        .attr('width', '100%').attr('height', '100%')
        .attr('viewBox', `0 0 ${W} ${H}`);

    d3Svg = svg;

    const zoom = d3.zoom().scaleExtent([0.2, 4])
        .on('zoom', e => g.attr('transform', e.transform));

    svg.call(zoom);
    d3Zoom = zoom;

    const g = svg.append('g');

    // Arrow marker
    svg.append('defs').append('marker')
        .attr('id', 'arrow').attr('viewBox', '0 -5 10 10')
        .attr('refX', 20).attr('refY', 0)
        .attr('markerWidth', 6).attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', 'rgba(148,163,184,0.4)');

    const sim = d3.forceSimulation(nodes)
        .force('link', d3.forceLink(links).id(d => d.id).distance(80).strength(0.3))
        .force('charge', d3.forceManyBody().strength(-200))
        .force('center', d3.forceCenter(W / 2, H / 2))
        .force('collision', d3.forceCollide(22));

    const link = g.append('g').selectAll('line').data(links).join('line')
        .attr('class', 'link')
        .attr('marker-end', 'url(#arrow)');

    const node = g.append('g').selectAll('g').data(nodes).join('g')
        .attr('class', 'node')
        .call(d3.drag()
            .on('start', (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
            .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y; })
            .on('end', (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
        );

    node.append('circle').attr('r', 10)
        .attr('fill', d => LAYER_COLORS[d.layer]?.bg || '#475569')
        .attr('stroke', d => cycleNodes.has(d.id) ? '#ef4444' : (LAYER_COLORS[d.layer]?.bg || '#475569'))
        .style('filter', d => `drop-shadow(0 0 5px ${LAYER_COLORS[d.layer]?.glow || 'rgba(71,85,105,0.4)'})`);

    node.append('text').attr('x', 13).attr('y', 4).text(d => d.label);

    // Tooltip
    node.on('mouseover', (e, d) => {
        document.getElementById('node-info').textContent = d.id.split(/[/\\]/).slice(-3).join('/');
    }).on('mouseout', () => {
        document.getElementById('node-info').textContent = 'Hover a node for details';
    });

    sim.on('tick', () => {
        link.attr('x1', d => d.source.x).attr('y1', d => d.source.y)
            .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
        node.attr('transform', d => `translate(${d.x},${d.y})`);
    });
}

function graphControls(action) {
    if (!d3Svg || !d3Zoom) return;
    if (action === 'zoom-in') d3Svg.transition().call(d3Zoom.scaleBy, 1.4);
    if (action === 'zoom-out') d3Svg.transition().call(d3Zoom.scaleBy, 0.7);
    if (action === 'reset') d3Svg.transition().call(d3Zoom.transform, d3.zoomIdentity);
}

/* ============ NAVIGATION ============ */
function switchTab(tab) {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
    document.getElementById(`tab-content-${tab}`).classList.add('active');

    // Rebuild graph when switching to graph tab if data exists
    if (tab === 'graph' && graphData) {
        setTimeout(() => buildGraph(graphData), 50);
    }
}

/* ============ HELPERS ============ */
function animateNumber(id, target, fmt = v => `${v}`) {
    const el = document.getElementById(id);
    const start = parseInt(el.textContent) || 0;
    const duration = 600;
    const startTime = performance.now();
    function step(now) {
        const p = Math.min((now - startTime) / duration, 1);
        el.textContent = fmt(Math.round(start + (target - start) * easeOut(p)));
        if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function setText(id, val) { document.getElementById(id).textContent = val; }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

let toastTimer;
function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

/* ============ AUTO-REFRESH ============ */
// Run scan on page load
window.addEventListener('load', () => {
    // Small delay to ensure all assets (D3, Chart.js) are fully ready
    setTimeout(() => {
        runScan();
        setInterval(runScan, 60000); // refresh every 60s instead of 30s to reduce load
    }, 1000);
});
