const firebaseUrl = 'https://fir-sample-a951b-default-rtdb.firebaseio.com/latest_readings.json';
const historicalUrl = 'https://fir-sample-a951b-default-rtdb.firebaseio.com/historical_readings.json';
const fallbackUrl = './sample_data.json';

const sensorSelect = document.getElementById('sensorSelect');
const sensorList = document.getElementById('sensorList');
const statusCard = document.getElementById('statusCard');
const sensorName = document.getElementById('sensorName');
const sensorLocation = document.getElementById('sensorLocation');
const sensorValue = document.getElementById('sensorValue');
const sensorUnit = document.getElementById('sensorUnit');
const sensorTimestamp = document.getElementById('sensorTimestamp');
const alertMessage = document.getElementById('alertMessage');
const historyChart = document.getElementById('historyChart');

function freshUrl(url) {
  return `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
}

function normalizeHistory(historyData) {
  if (!historyData || typeof historyData !== 'object') {
    return [];
  }

  return Object.entries(historyData)
    .map(([, value]) => {
      if (value && typeof value === 'object' && typeof value.value === 'number' && typeof value.timestamp === 'number') {
        return value;
      }
      return null;
    })
    .filter(Boolean)
    .sort((a, b) => a.timestamp - b.timestamp);
}

let latestReadings = {};
let historicalReadings = {};
let sensorsMeta = {};
let selectedSensor = '';

async function loadData() {
  try {
    const fallbackResponse = await fetch(fallbackUrl);
    const fallbackData = fallbackResponse.ok ? await fallbackResponse.json() : null;

    latestReadings = {};
    historicalReadings = {};
    sensorsMeta = {};

    try {
      const latestResponse = await fetch(freshUrl(firebaseUrl), { cache: 'no-store' });
      if (latestResponse.ok) {
        latestReadings = await latestResponse.json();
      }
    } catch (error) {
      console.warn('Firebase latest readings unavailable, using bundled sample data instead.', error);
    }

    try {
      const historyResponse = await fetch(freshUrl(historicalUrl), { cache: 'no-store' });
      if (historyResponse.ok) {
        historicalReadings = await historyResponse.json();
      }
    } catch (error) {
      console.warn('Firebase historical readings unavailable, using bundled sample data instead.', error);
    }

    if (!latestReadings || Object.keys(latestReadings).length === 0) {
      latestReadings = fallbackData?.latest_readings || {};
    }
    if (!historicalReadings || Object.keys(historicalReadings).length === 0) {
      historicalReadings = fallbackData?.historical_readings || {};
    }
    sensorsMeta = fallbackData?.sensors || {};
  } catch (error) {
    console.error('Unable to load sensor data.', error);
  }

  const sensorIds = Object.keys({ ...latestReadings, ...historicalReadings, ...sensorsMeta });
  const sortedIds = sensorIds.sort((a, b) => a.localeCompare(b));

  sensorSelect.innerHTML = '';
  sortedIds.forEach((sensorId) => {
    const option = document.createElement('option');
    option.value = sensorId;
    option.textContent = sensorsMeta[sensorId]?.name || sensorId;
    sensorSelect.appendChild(option);
  });

  if (!selectedSensor || !sortedIds.includes(selectedSensor)) {
    selectedSensor = sortedIds[0] || '';
  }

  sensorSelect.value = selectedSensor;
  render();
}

function render() {
  if (!selectedSensor) {
    sensorName.textContent = 'No sensor selected';
    sensorLocation.textContent = 'Waiting…';
    sensorValue.textContent = '--';
    sensorUnit.textContent = '';
    sensorTimestamp.textContent = '';
    alertMessage.textContent = 'No data available.';
    historyChart.innerHTML = '';
    sensorList.innerHTML = '';
    return;
  }

  const latest = latestReadings[selectedSensor];
  const history = normalizeHistory(historicalReadings[selectedSensor] || {});
  const metadata = sensorsMeta[selectedSensor] || {};
  const value = typeof latest?.value === 'number' ? latest.value : history[history.length - 1]?.value;
  const isOverThreshold = typeof value === 'number' && value > 30;

  statusCard.classList.toggle('alert', isOverThreshold);
  sensorName.textContent = metadata.name || selectedSensor;
  sensorLocation.textContent = metadata.location || 'Unknown location';
  sensorValue.textContent = typeof value === 'number' ? value.toFixed(1) : '--';
  sensorUnit.textContent = metadata.unit || '';
  sensorTimestamp.textContent = latest?.timestamp
    ? `Last updated ${new Date(latest.timestamp).toLocaleString()}`
    : 'No timestamp available';
  alertMessage.textContent = isOverThreshold
    ? '⚠️ Temperature is above 30°C.'
    : 'Temperature is within the expected range.';

  renderSensorList();
  renderHistoryChart(history, metadata.unit || '');
}

function renderSensorList() {
  const sensorIds = Object.keys({ ...latestReadings, ...historicalReadings, ...sensorsMeta }).sort((a, b) => a.localeCompare(b));
  sensorList.innerHTML = '';

  sensorIds.forEach((sensorId) => {
    const latest = latestReadings[sensorId];
    const metadata = sensorsMeta[sensorId] || {};
    const item = document.createElement('li');
    const value = typeof latest?.value === 'number' ? latest.value.toFixed(1) : '--';

    item.innerHTML = `
      <div>
        <strong>${metadata.name || sensorId}</strong>
        <div class="muted">${metadata.location || ''}</div>
      </div>
      <span>${value} ${metadata.unit || ''}</span>
    `;
    sensorList.appendChild(item);
  });
}

function renderHistoryChart(history, unit) {
  historyChart.innerHTML = '';

  if (!history.length) {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', '50%');
    text.setAttribute('y', '50%');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('class', 'axis-label');
    text.textContent = 'No history available';
    historyChart.appendChild(text);
    return;
  }

  const values = history.map((entry) => entry.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const range = maxValue - minValue || 1;
  const width = 460;
  const height = 180;
  const left = 30;
  const top = 20;
  const chartHeight = height - 40;

  const axis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  axis.setAttribute('x1', left);
  axis.setAttribute('y1', top + chartHeight);
  axis.setAttribute('x2', left + width);
  axis.setAttribute('y2', top + chartHeight);
  axis.setAttribute('stroke', '#4b647a');
  axis.setAttribute('stroke-width', '1');
  historyChart.appendChild(axis);

  const points = history.map((entry, index) => {
    const x = left + (index * width) / Math.max(history.length - 1, 1);
    const y = top + chartHeight - ((entry.value - minValue) / range) * chartHeight;
    return `${x},${y}`;
  });

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', latestReadings[selectedSensor]?.value > 30 ? '#ff4d4f' : '#39b2ff');
  path.setAttribute('stroke-width', '3');
  path.setAttribute('points', points.join(' '));
  historyChart.appendChild(path);

  history.forEach((entry, index) => {
    const x = left + (index * width) / Math.max(history.length - 1, 1);
    const y = top + chartHeight - ((entry.value - minValue) / range) * chartHeight;
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', '4');
    circle.setAttribute('fill', latestReadings[selectedSensor]?.value > 30 ? '#ff4d4f' : '#39b2ff');
    historyChart.appendChild(circle);
  });

  const labels = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  labels.setAttribute('x', left + width / 2);
  labels.setAttribute('y', top + chartHeight + 30);
  labels.setAttribute('text-anchor', 'middle');
  labels.setAttribute('class', 'axis-label');
  labels.textContent = `Historical trend (${unit || 'value'})`;
  historyChart.appendChild(labels);
}

sensorSelect.addEventListener('change', (event) => {
  selectedSensor = event.target.value;
  render();
});

loadData();
setInterval(loadData, 15000);
