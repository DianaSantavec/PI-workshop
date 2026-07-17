# Sensor Dashboard with Firebase streaming

This project contains a simple web dashboard that reads sensor data from a Firebase Realtime Database and shows:

- the latest reading for each sensor
- a live sensor list
- a historical graph for the selected sensor
- a red warning state when the temperature is above 30°C

It also includes a small Node.js streamer that publishes fake sensor updates into the same Firebase database so the UI can update over time.

## What is included

- [index.html](index.html) — the dashboard page
- [styles.css](styles.css) — styling for the UI
- [app.js](app.js) — frontend logic that fetches data from Firebase and updates the page
- [sample_data.json](sample_data.json) — sample sensor data used as fallback and as the basis for the fake readings
- [firebase-streamer/stream-readings.js](firebase-streamer/stream-readings.js) — Node.js script that writes fake readings to Firebase
- [firebase-streamer/package.json](firebase-streamer/package.json) — Node dependencies and start script

## How it works

1. The web app loads the latest sensor readings from Firebase and renders them in the browser.
2. It also loads historical readings and draws a simple graph for the selected sensor.
3. The Node.js streamer periodically publishes randomized fake readings to the Firebase database.
4. The dashboard refreshes the data every few seconds so the page stays current.

## Run the web app

From the project root, start a simple local web server:

```bash
cd firebase-sample-project
python3 -m http.server 8000
```

Then open:

```text
http://127.0.0.1:8000/
```

## Run the Firebase streamer

Open a terminal in the streamer folder:

```bash
cd firebase-sample-project/firebase-streamer
npm install
```

Export the Firebase credentials and database URL:

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account.json"
export FIREBASE_DATABASE_URL="https://fir-sample-a951b-default-rtdb.firebaseio.com"
export INTERVAL_MS=4000
```

Start the streamer:

```bash
npm start
```

## Notes

- The web app will use the Firebase data if it is available.
- If Firebase is unavailable, it can fall back to the sample data in [sample_data.json](sample_data.json).
