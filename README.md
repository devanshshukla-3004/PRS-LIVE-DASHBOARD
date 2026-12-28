# PRS Command Center

A live engineering dashboard for the **Puncture Rescue System (PRS)** academic prototype.

## Live prototype capabilities

- Authenticated ESP8266 telemetry ingestion at `POST /api/telemetry`.
- Live MPU-family accelerometer/vibration readings and rolling signal history.
- NEO-6M GPS fix, satellite count and coordinates.
- DS18B20 temperature probe status and measured temperature when a valid reading is available.
- SSD1306 OLED connection status reported by the ESP8266 firmware.
- Live dashboard polling, device freshness/health, vibration event alerts and presentation mode.
- Vibration event history with start/end snapshots, duration and CSV export.
- Weather context is ambient weather information and is never labelled as tyre temperature.

## Explicitly simulated / experimental

- **Tyre pressure:** 32 PSI is a software simulation only. No physical pressure measurement is claimed.
- **Incident classification:** vibration events are experimental signal alerts, not confirmed punctures or validated safety decisions.
- **Simulation Lab:** isolated client-side scenarios for explaining and testing rule concepts. Its values do not enter live telemetry or incident history.

## Access protection

- Configure `PRS_DASHBOARD_PASSWORD` in Vercel Production and Preview environments.
- Dashboard login uses an HTTP-only, Secure, SameSite=Lax session cookie (12-hour lifetime).
- Dashboard GET APIs and incident history require the authenticated session.
- Device telemetry POST is separately protected by `PRS_DEVICE_TOKEN`.
- Never put Wi-Fi credentials, device tokens or dashboard passwords in source code or commits.

## Configure live telemetry

1. Configure Upstash Redis REST URL and token.
2. Configure `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `PRS_DEVICE_TOKEN`, and `PRS_DASHBOARD_PASSWORD` in Vercel.
3. Upload the current PRS firmware with the matching device token kept locally.
4. Keep the ESP8266 online; send authenticated telemetry every 3–5 seconds.
5. The dashboard marks device telemetry stale after 15 seconds.

## API contract

- Device: `POST /api/telemetry`, JSON body, `Authorization: Bearer <PRS_DEVICE_TOKEN>`.
- Dashboard: `GET /api/telemetry`, latest snapshot plus rolling MPU history (requires dashboard login).
- Incidents: `GET /api/incidents`, latest 100 persistent incident records (requires dashboard login).
- Latest telemetry TTL: 120 seconds.
- Vibration history: maximum 180 points, 15-minute TTL.
- Incident records: persistent Redis keys and sorted index.

## Run locally

```bash
npm install
npm run dev
```

For local use, add the four environment variables above to `.env.local`.

Built with Next.js, TypeScript, Tailwind CSS, Recharts and Upstash Redis REST.
