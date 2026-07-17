const admin = require('firebase-admin');
const fs = require('fs');

const databaseUrl = process.env.FIREBASE_DATABASE_URL || 'https://fir-sample-a951b-default-rtdb.firebaseio.com';
const intervalMs = Number(process.env.INTERVAL_MS || 4000);
const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIREBASE_CREDENTIAL_FILE;

if (!credentialPath) {
  console.error('Missing Firebase credentials. Set GOOGLE_APPLICATION_CREDENTIALS (or FIREBASE_CREDENTIAL_FILE) to a service-account JSON file before starting the script.');
  process.exit(1);
}

if (!fs.existsSync(credentialPath)) {
  console.error(`Firebase credentials file not found: ${credentialPath}`);
  process.exit(1);
}

try {
  admin.initializeApp({
    credential: admin.credential.cert(credentialPath),
    databaseURL: databaseUrl
  });
} catch (error) {
  console.error('Unable to initialize Firebase Admin SDK:', error.message);
  process.exit(1);
}

const db = admin.database();

const sampleDataPath = require('path').resolve(__dirname, '..', 'sample_data.json');
const sampleData = JSON.parse(fs.readFileSync(sampleDataPath, 'utf8'));
const sensorDefinitions = sampleData.sensors || {};
const sensors = Object.keys(sensorDefinitions).map((id) => ({
  id,
  base: sampleData.latest_readings?.[id]?.value ?? 20,
  drift: id.toLowerCase().includes('temp') ? 0.35 : 0.2
}));

let tick = 0;

function makeReading(sensor) {
  const randomFactor = (Math.random() - 0.5) * 2;
  const wave = Math.sin((tick + sensor.id.length) / 4);
  const jitter = (Math.random() - 0.5) * sensor.drift;
  const value = sensor.base + randomFactor * sensor.drift + wave * sensor.drift * 0.5 + jitter;
  return Number(value.toFixed(1));
}

async function publishReadings() {
  const latestPayload = {};
  const timestamp = Date.now();

  sensors.forEach((sensor) => {
    const value = makeReading(sensor);
    latestPayload[sensor.id] = { value, timestamp };
  });

  try {
    await db.ref('latest_readings').set(latestPayload);
    console.log(`[${new Date(timestamp).toISOString()}] Published ${Object.keys(latestPayload).length} readings`);
  } catch (error) {
    console.error('Failed to write latest readings:', error);
  }

  for (const sensor of sensors) {
    const historyEntry = {
      value: makeReading(sensor),
      timestamp
    };

    try {
      await db.ref(`historical_readings/${sensor.id}`).push(historyEntry);
    } catch (error) {
      console.error(`Failed to write history for ${sensor.id}:`, error);
    }
  }

  tick += 1;
}

publishReadings().catch((error) => {
  console.error('Initial publish failed:', error);
  process.exit(1);
});

setInterval(() => {
  publishReadings().catch((error) => {
    console.error('Periodic publish failed:', error);
  });
}, intervalMs);

process.on('SIGINT', () => {
  console.log('Stopping stream.');
  process.exit(0);
});
