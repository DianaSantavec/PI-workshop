# Firebase streamer

This small Node.js script uses the Firebase Admin SDK to write fake sensor readings to the Realtime Database every few seconds.

## Setup

1. Install dependencies:
   ```bash
   cd firebase-streamer
   npm install
   ```
2. Download a Firebase service account JSON file from the Firebase console and point the environment variable to it:
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account.json"
   export FIREBASE_DATABASE_URL="https://fir-sample-a951b-default-rtdb.firebaseio.com"
   export INTERVAL_MS=4000
   ```
3. Start the stream:
   ```bash
   npm start
   ```

The script writes to:
- `latest_readings`
- `historical_readings/<sensor-id>`
