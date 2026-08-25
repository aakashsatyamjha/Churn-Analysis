// Global Application State
let rawCSVData = [];
let processedDataset = [];
let chartInstances = {};

// DOM Elements
const dropZone = document.getElementById('dropZone');
const csvFileInput = document.getElementById('csvFileInput');
const fileInfoBar = document.getElementById('fileInfoBar');
const fileNameText = document.getElementById('fileNameText');
const fileMetaText = document.getElementById('fileMetaText');
const removeFileBtn = document.getElementById('removeFileBtn');
const sampleDataBtn = document.getElementById('sampleDataBtn');
const exportReportBtn = document.getElementById('exportReportBtn');
const dashboardContent = document.getElementById('dashboardContent');
const tableSearchInput = document.getElementById('tableSearchInput');
const statusFilterSelect = document.getElementById('statusFilterSelect');

// Event Listeners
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
    handleCSVFile(files[0]);
  }
});

csvFileInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) {
    handleCSVFile(e.target.files[0]);
  }
});

removeFileBtn.addEventListener('click', resetFileState);
sampleDataBtn.addEventListener('click', loadSampleDataset);
exportReportBtn.addEventListener('click', exportSummaryReport);

tableSearchInput.addEventListener('input', filterAndRenderTable);
statusFilterSelect.addEventListener('change', filterAndRenderTable);

// 1. CSV Processing & Parsing
function handleCSVFile(file) {
  fileNameText.textContent = file.name;
  
  Papa.parse(file, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
    complete: function (results) {
      if (results.data && results.data.length > 0) {
        rawCSVData = results.data;
        fileMetaText.textContent = `${rawCSVData.length} records parsed successfully`;
        dropZone.style.display = 'none';
        fileInfoBar.style.display = 'flex';
        dashboardContent.style.display = 'block';
        exportReportBtn.style.display = 'inline-block';
        
        processDataset(rawCSVData);
      } else {
        alert('Could not parse any rows from the selected CSV file. Please check file format.');
      }
    },
    error: function (err) {
      alert('Error reading CSV file: ' + err.message);
    }
  });
}

function loadSampleDataset() {
  fetch('example1_telecom_churn.csv')
    .then(response => {
      if (!response.ok) throw new Error('Default dataset file example1_telecom_churn.csv not found');
      return response.text();
    })
    .then(csvText => {
      Papa.parse(csvText, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: function (results) {
          rawCSVData = results.data;
          fileNameText.textContent = 'example1_telecom_churn.csv (Default Dataset)';
          fileMetaText.textContent = `${rawCSVData.length} rows loaded`;
          dropZone.style.display = 'none';
          fileInfoBar.style.display = 'flex';
          dashboardContent.style.display = 'block';
          exportReportBtn.style.display = 'inline-block';
          
          processDataset(rawCSVData);
        }
      });
    })
    .catch(err => {
      alert('Unable to load default dataset: ' + err.message);
    });
}

function resetFileState() {
  rawCSVData = [];
  processedDataset = [];
  dropZone.style.display = 'block';
  fileInfoBar.style.display = 'none';
  dashboardContent.style.display = 'none';
  exportReportBtn.style.display = 'none';
  csvFileInput.value = '';
}

// 2. Intelligent Multi-Column Matching & Auto-Categorization
function processDataset(data) {
  if (!data || data.length === 0) return;

  const sampleRow = data[0];
  const rawKeys = Object.keys(sampleRow);
  const keys = rawKeys.map(k => String(k).trim());

  // Flexible Regex/Substring Matcher
  const findKey = (patterns) => {
    return keys.find(k => patterns.some(p => {
      const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanPat = p.toLowerCase().replace(/[^a-z0-9]/g, '');
      return cleanKey.includes(cleanPat);
    }));
  };

  const colId = findKey(['customerid', 'customer_id', 'user_id', 'company_id', 'id', 'account_id']) || keys[0];
  const colName = findKey(['customer_name', 'company_name', 'name', 'user_name', 'client']) || colId;
  
  // Expanded Charges Column Finder
  const colCharges = findKey(['monthly_charges', 'monthly_cost', 'monthly_charge', 'charges', 'charge', 'amount', 'price', 'cost', 'fee', 'mrr']) || null;
  
  // Expanded Plan Finder
  const colPlan = findKey(['plan_type', 'subscription_tier', 'plan_tier', 'plan', 'tier', 'package', 'subscription', 'service', 'internet_service']) || null;
  
  // Expanded Contract Finder
  const colContract = findKey(['contract_type', 'billing_frequency', 'contract', 'term', 'billing_cycle', 'billing', 'frequency', 'payment_plan']) || null;
  
  // Expanded Date & Reason Finders
  const colCancelDate = findKey(['cancellation_date', 'cancel_date', 'end_date', 'drop_date']) || null;
  const colCancelReason = findKey(['cancellation_reason', 'cancel_reason', 'reason', 'churn_reason', 'cause']) || null;
  
  // Expanded Churn Flag Finder
  const colChurnFlag = findKey(['churn_flag', 'churn_status', 'churn', 'churned', 'status', 'cancelled', 'is_churned', 'is_active', 'retained', 'active']) || null;
  
  // Support & CSAT Finders
  const colCsat = findKey(['csat_score', 'satisfaction_rating', 'csat', 'satisfaction', 'rating', 'score']) || null;
  const colEscalation = findKey(['escalations', 'escalation', 'complaints', 'support_tickets', 'tickets', 'delivery_delays', 'ticket_count']) || null;

  // Find categorical columns for dynamic fallback charting
  const categoricalCols = keys.filter(k => {
    if ([colId, colName, colCharges, colCancelDate].includes(k)) return false;
    const uniqueVals = new Set(data.map(row => String(row[k] || '').trim()).filter(v => v !== ''));
    return uniqueVals.size >= 2 && uniqueVals.size <= 12;
  });

  const activePlanCol = colPlan || (categoricalCols.length > 0 ? categoricalCols[0] : null);
  const activeContractCol = colContract || (categoricalCols.length > 1 ? categoricalCols[1] : (categoricalCols.length > 0 ? categoricalCols[0] : null));

  processedDataset = data.map((row, idx) => {
    let monthlyCharge = colCharges && row[colCharges] != null ? parseFloat(String(row[colCharges]).replace(/[^0-9.]/g, '')) : 0;
    if (isNaN(monthlyCharge)) monthlyCharge = 0;

    let isChurned = false;
    if (colChurnFlag && row[colChurnFlag] != null) {
      const val = String(row[colChurnFlag]).trim().toLowerCase();
      if (val === '1' || val === 'true' || val === 'yes' || val === 'churned' || val === 'cancelled') {
        isChurned = true;
      } else if (val === '0' || val === 'false' || val === 'no' || val === 'active' || val === 'retained') {
        isChurned = false;
      }
    } else if (colCancelDate && row[colCancelDate] != null && String(row[colCancelDate]).trim() !== '' && String(row[colCancelDate]).toLowerCase() !== 'null' && String(row[colCancelDate]).toLowerCase() !== 'nat') {
      isChurned = true;
    } else if (colCancelReason && row[colCancelReason] != null && String(row[colCancelReason]).trim() !== '') {
      isChurned = true;
    }

    const planVal = activePlanCol && row[activePlanCol] != null ? String(row[activePlanCol]).trim() : 'General';
    const contractVal = activeContractCol && row[activeContractCol] != null ? String(row[activeContractCol]).trim() : 'Standard';

    return {
      id: row[colId] ? String(row[colId]) : `CUST-${idx + 1}`,
      name: row[colName] ? String(row[colName]) : `Customer ${idx + 1}`,
      plan: planVal !== '' ? planVal : 'General',
      contract: contractVal !== '' ? contractVal : 'Standard',
      charges: monthlyCharge,
      isChurned: isChurned,
      cancelReason: colCancelReason && row[colCancelReason] ? String(row[colCancelReason]).trim() : 'N/A',
      csat: colCsat && row[colCsat] != null ? parseFloat(row[colCsat]) : null,
      escalation: colEscalation && row[colEscalation] != null ? String(row[colEscalation]).trim() : 'No',
      rawRow: row
    };
  });

  // Calculate Metrics
  renderMetrics(processedDataset);

  // Render Visualizations with dynamic headings
  renderCharts(processedDataset, activePlanCol, activeContractCol, colCancelReason, colCsat, colEscalation);

  // Render Strategic Insights
  renderInsights(processedDataset, activePlanCol);

  // Populate Table
  filterAndRenderTable();
}

// 3. Render Metric Cards
function renderMetrics(data) {
  const total = data.length;
  const churned = data.filter(d => d.isChurned).length;
  const active = total - churned;
  const churnRate = total > 0 ? (churned / total) * 100 : 0;
  const retentionRate = 100 - churnRate;

  const totalRevenue = data.reduce((sum, d) => sum + d.charges, 0);
  const arpu = total > 0 ? totalRevenue / total : 0;
  const revenueLost = data.filter(d => d.isChurned).reduce((sum, d) => sum + d.charges, 0);

  document.getElementById('totalCustomersMetric').textContent = total.toLocaleString();
  document.getElementById('activeVsChurnedText').textContent = `${active} active | ${churned} churned`;

  document.getElementById('churnRateMetric').textContent = `${churnRate.toFixed(2)}%`;
  document.getElementById('churnRateSubtext').textContent = `Retention Rate: ${retentionRate.toFixed(2)}%`;

  document.getElementById('arpuMetric').textContent = `$${arpu.toFixed(2)}`;
  document.getElementById('revenueLostMetric').textContent = `$${revenueLost.toFixed(2)}`;
}

// 4. Robust Dynamic Chart Renderer
function renderCharts(data, planColName, contractColName, reasonColName, csatColName, escColName) {
  // Clear previous chart instances
  Object.keys(chartInstances).forEach(key => {
    if (chartInstances[key]) chartInstances[key].destroy();
  });

  const defaultFont = { family: "'Inter', sans-serif", size: 12 };
  const darkTextColor = '#94a3b8';
  const palette = ['#f87171', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#38bdf8', '#4ade80'];

  // Dynamic Chart Card Headers
  const setCardTitle = (canvasId, titleText) => {
    const canvas = document.getElementById(canvasId);
    if (canvas && canvas.closest('.chart-card')) {
      const h3 = canvas.closest('.chart-card').querySelector('h3');
      if (h3) h3.textContent = titleText;
    }
  };

  setCardTitle('planChurnChart', planColName ? `Churn Rate by ${formatLabel(planColName)}` : 'Churn Rate by Category');
  setCardTitle('contractChurnChart', contractColName ? `Churn Rate by ${formatLabel(contractColName)}` : 'Churn Rate by Contract Type');
  setCardTitle('reasonsChart', reasonColName ? 'Top Cancellation Reasons' : 'Churn Breakdown by State / Category');
  setCardTitle('csatChart', (csatColName || escColName) ? `Satisfaction & Support Impact` : 'Churn vs Active Customer Ratio');

  // --- Chart 1: Category / Plan Churn Rate Bar Chart ---
  const planStats = {};
  data.forEach(d => {
    const p = d.plan;
    if (!planStats[p]) planStats[p] = { total: 0, churned: 0 };
    planStats[p].total++;
    if (d.isChurned) planStats[p].churned++;
  });

  const planLabels = Object.keys(planStats);
  const planChurnRates = planLabels.map(p => {
    const total = planStats[p].total;
    return total > 0 ? parseFloat(((planStats[p].churned / total) * 100).toFixed(2)) : 0;
  });

  const ctxPlan = document.getElementById('planChurnChart').getContext('2d');
  chartInstances.planChart = new Chart(ctxPlan, {
    type: 'bar',
    data: {
      labels: planLabels,
      datasets: [{
        label: 'Churn Rate (%)',
        data: planChurnRates,
        backgroundColor: planLabels.map((_, i) => palette[i % palette.length] + 'B3'),
        borderColor: planLabels.map((_, i) => palette[i % palette.length]),
        borderWidth: 1.5,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          max: Math.max(...planChurnRates, 10) > 80 ? 100 : undefined,
          ticks: { color: darkTextColor, font: defaultFont, callback: v => v + '%' },
          grid: { color: 'rgba(255, 255, 255, 0.05)' }
        },
        x: { ticks: { color: darkTextColor, font: defaultFont }, grid: { display: false } }
      }
    }
  });

  // --- Chart 2: Contract / Frequency Doughnut Chart ---
  const contractStats = {};
  data.forEach(d => {
    const c = d.contract;
    if (!contractStats[c]) contractStats[c] = { total: 0, churned: 0 };
    contractStats[c].total++;
    if (d.isChurned) contractStats[c].churned++;
  });

  const contractLabels = Object.keys(contractStats);
  const contractChurnData = contractLabels.map(c => contractStats[c].churned);

  const ctxContract = document.getElementById('contractChurnChart').getContext('2d');
  chartInstances.contractChart = new Chart(ctxContract, {
    type: 'doughnut',
    data: {
      labels: contractLabels,
      datasets: [{
        data: contractChurnData.some(v => v > 0) ? contractChurnData : contractLabels.map(c => contractStats[c].total),
        backgroundColor: contractLabels.map((_, i) => palette[i % palette.length]),
        borderColor: '#0b0f19',
        borderWidth: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: darkTextColor, font: defaultFont } }
      }
    }
  });

  // --- Chart 3: Cancellation Reasons or Top Category Churn ---
  const reasonCounts = {};
  if (reasonColName) {
    data.filter(d => d.isChurned && d.cancelReason !== 'N/A' && d.cancelReason !== '').forEach(d => {
      const r = d.cancelReason;
      reasonCounts[r] = (reasonCounts[r] || 0) + 1;
    });
  }

  // Fallback if no cancellation reasons: group churn by raw state/category
  if (Object.keys(reasonCounts).length === 0) {
    data.filter(d => d.isChurned).forEach(d => {
      const r = d.rawRow.state || d.rawRow.country || d.rawRow.gender || d.plan;
      if (r) reasonCounts[r] = (reasonCounts[r] || 0) + 1;
    });
  }

  const reasonLabels = Object.keys(reasonCounts);
  const reasonValues = reasonLabels.map(r => reasonCounts[r]);

  const ctxReason = document.getElementById('reasonsChart').getContext('2d');
  chartInstances.reasonChart = new Chart(ctxReason, {
    type: 'bar',
    data: {
      labels: reasonLabels.length > 0 ? reasonLabels : ['All Subscribers Retained'],
      datasets: [{
        label: 'Churned Count',
        data: reasonValues.length > 0 ? reasonValues : [0],
        backgroundColor: 'rgba(251, 191, 36, 0.75)',
        borderColor: '#fbbf24',
        borderWidth: 1.5,
        borderRadius: 8
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: darkTextColor, font: defaultFont }, grid: { color: 'rgba(255, 255, 255, 0.05)' } },
        y: { ticks: { color: darkTextColor, font: defaultFont }, grid: { display: false } }
      }
    }
  });

  // --- Chart 4: CSAT & Support Escalation Impact ---
  const escGroups = {};
  data.forEach(d => {
    let escKey = d.escalation !== 'N/A' && d.escalation !== '' ? d.escalation : 'No Tickets';
    if (!escGroups[escKey]) escGroups[escKey] = { total: 0, churned: 0 };
    escGroups[escKey].total++;
    if (d.isChurned) escGroups[escKey].churned++;
  });

  const escLabels = Object.keys(escGroups);
  const escChurnData = escLabels.map(k => escGroups[k].churned);

  const ctxCsat = document.getElementById('csatChart').getContext('2d');
  chartInstances.csatChart = new Chart(ctxCsat, {
    type: 'bar',
    data: {
      labels: escLabels,
      datasets: [{
        label: 'Churned Subscribers',
        data: escChurnData,
        backgroundColor: escLabels.map((_, i) => palette[(i + 2) % palette.length] + 'CC'),
        borderColor: escLabels.map((_, i) => palette[(i + 2) % palette.length]),
        borderWidth: 1.5,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { color: darkTextColor, font: defaultFont }, grid: { color: 'rgba(255, 255, 255, 0.05)' } },
        x: { ticks: { color: darkTextColor, font: defaultFont }, grid: { display: false } }
      }
    }
  });
}

function formatLabel(str) {
  if (!str) return 'Category';
  return str.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

// 5. Automated Strategic Insights Generator
function renderInsights(data, planColName) {
  const container = document.getElementById('insightsList');
  container.innerHTML = '';

  const total = data.length;
  const churned = data.filter(d => d.isChurned);

  const planStats = {};
  data.forEach(d => {
    if (!planStats[d.plan]) planStats[d.plan] = { total: 0, churned: 0 };
    planStats[d.plan].total++;
    if (d.isChurned) planStats[d.plan].churned++;
  });

  let highestChurnPlan = null;
  let highestPlanRate = -1;
  Object.keys(planStats).forEach(p => {
    const r = (planStats[p].churned / planStats[p].total) * 100;
    if (r > highestPlanRate) {
      highestPlanRate = r;
      highestChurnPlan = p;
    }
  });

  const insights = [];

  if (highestChurnPlan && highestPlanRate > 0) {
    insights.push({
      badge: '⚠️',
      title: `High Churn Risk in ${highestChurnPlan} Tier`,
      desc: `${highestChurnPlan} subscribers show the highest churn rate at ${highestPlanRate.toFixed(1)}%. Consider revising feature packages or introducing targeted retention discounts.`
    });
  }

  const revenueLost = churned.reduce((sum, d) => sum + d.charges, 0);
  if (revenueLost > 0) {
    insights.push({
      badge: '💸',
      title: 'Revenue Retention Target',
      desc: `Current churn accounts for $${revenueLost.toFixed(2)} in lost recurring revenue. Targeted win-back campaigns can recover up to 30-40% of this recurring income.`
    });
  } else {
    insights.push({
      badge: '🎉',
      title: 'Strong Subscriber Retention',
      desc: `Zero active revenue loss detected in this dataset. Maintain current customer engagement and support standards.`
    });
  }

  insights.forEach(item => {
    const div = document.createElement('div');
    div.className = 'insight-item';
    div.innerHTML = `
      <div class="insight-badge">${item.badge}</div>
      <div class="insight-text">
        <h4>${item.title}</h4>
        <p>${item.desc}</p>
      </div>
    `;
    container.appendChild(div);
  });
}

// 6. Data Table Filtering & Rendering
function filterAndRenderTable() {
  const searchTerm = tableSearchInput.value.toLowerCase().trim();
  const filterVal = statusFilterSelect.value;

  const filtered = processedDataset.filter(d => {
    const matchesSearch = 
      d.id.toLowerCase().includes(searchTerm) ||
      d.name.toLowerCase().includes(searchTerm) ||
      d.plan.toLowerCase().includes(searchTerm) ||
      d.contract.toLowerCase().includes(searchTerm) ||
      d.cancelReason.toLowerCase().includes(searchTerm);

    let matchesStatus = true;
    if (filterVal === 'churned') matchesStatus = d.isChurned;
    else if (filterVal === 'active') matchesStatus = !d.isChurned;

    return matchesSearch && matchesStatus;
  });

  const headerRow = document.getElementById('tableHeaderRow');
  const tbody = document.getElementById('tableBody');

  headerRow.innerHTML = `
    <th>ID / Name</th>
    <th>Customer Name</th>
    <th>Plan / Tier</th>
    <th>Contract / Type</th>
    <th>Monthly Charge</th>
    <th>CSAT / Score</th>
    <th>Status</th>
    <th>Cancellation Details</th>
  `;

  tbody.innerHTML = filtered.map(d => `
    <tr>
      <td><strong>${d.id}</strong></td>
      <td>${d.name}</td>
      <td>${d.plan}</td>
      <td>${d.contract}</td>
      <td>$${d.charges.toFixed(2)}</td>
      <td>${d.csat !== null ? d.csat : 'N/A'}</td>
      <td>
        <span class="status-tag ${d.isChurned ? 'status-churned' : 'status-active'}">
          ${d.isChurned ? 'CHURNED' : 'ACTIVE'}
        </span>
      </td>
      <td>${d.cancelReason}</td>
    </tr>
  `).join('');
}

// 7. Export Summary Report (CSV)
function exportSummaryReport() {
  if (processedDataset.length === 0) return;

  const exportData = processedDataset.map(d => ({
    CustomerID: d.id,
    CustomerName: d.name,
    PlanOrTier: d.plan,
    ContractOrType: d.contract,
    MonthlyCharges: d.charges,
    CSATScore: d.csat,
    EscalationsOrTickets: d.escalation,
    ChurnStatus: d.isChurned ? 'Churned' : 'Active',
    CancellationReason: d.cancelReason
  }));

  const csv = Papa.unparse(exportData);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `churn_analysis_report_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
