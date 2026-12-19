<img width="1329" height="1164" alt="db36a6c9-2e7a-435f-aa61-fad7190f1660" src="https://github.com/user-attachments/assets/a76cda00-e737-4720-9d1a-d54f58a5bfbe" />
<img width="1325" height="1157" alt="81473450-a32e-462b-bb67-82d86309d5a4" src="https://github.com/user-attachments/assets/15e94e41-7f4d-48d4-b54b-559193d1f57c" />



# Gather Watch Party

A shared virtual browser for watching together. Each room uses a room code and shareable URL, with live participant presence and an ad-filtered Hyperbeam browser.

## Run locally

1. Use Node.js 22.12 or newer.
2. Install dependencies with npm ci.
3. Copy .env.example to .env and add your Hyperbeam API key:

       HB_API_KEY=your_hyperbeam_api_key_here

4. Start Vite and Netlify Functions together:

       npx netlify dev

5. Open http://localhost:8888. Create a room, then share its URL or room code with other viewers.

Run npm run build to verify the production build.

## Deploy to Netlify

1. Import the repository into Netlify or initialize the site with npx netlify init.
2. Set HB_API_KEY in the Netlify environment variables.
3. Deploy. The Netlify configuration builds the Vite app and publishes dist.

## Rooms and functions

Creating a room calls POST /.netlify/functions/session without a room code. Joining calls the same endpoint with a room code. The endpoint checks same-site requests, reuses tagged rooms, and limits the account to two active rooms. New sessions use the selected region (Asia by default), uBlock (on by default), smooth quality, and bounded offline, inactive, and absolute timeouts.

DELETE /.netlify/functions/session accepts a session_id and ends the shared browser session. The presence function accepts POST heartbeats and DELETE departures at /.netlify/functions/presence; POST with `action: "leave"` is also supported for page-exit beacons. Inactive users are removed after 45 seconds, and the browser pauses heartbeats while the tab is hidden.
