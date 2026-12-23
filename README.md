<<<<<<< HEAD

<img width="1325" height="1157" alt="81473450-a32e-462b-bb67-82d86309d5a4" src="https://github.com/user-attachments/assets/15e94e41-7f4d-48d4-b54b-559193d1f57c" />

<img width="1329" height="1164" alt="db36a6c9-2e7a-435f-aa61-fad7190f1660" src="https://github.com/user-attachments/assets/a76cda00-e737-4720-9d1a-d54f58a5bfbe" />

# Gather Watch Party
=======
# Gather
>>>>>>> 82138ed (Added Room hub and playable games with a little bit polishing of the Ui)

Gather is a private shared room for watching together or playing multiplayer games. A room opens in its Hub first; the Hyperbeam virtual browser is created only when a room member launches it.

## Run locally

1. Use Node.js 22.12 or newer.
2. Install packages with `npm ci`.
3. Add `HB_API_KEY=...` to a local `.env` file.
4. Start the frontend and Netlify Functions together with `npx netlify dev`.
5. Open the local URL Netlify prints (normally `http://localhost:8888`). Plain `npm run dev` serves Vite only and does not expose the functions.

Run `npm run build` to verify the production client bundle.

## Room flow and state

- The entry screen creates a six-character code or joins one from a shared URL.
- `POST /.netlify/functions/room-state` handles `sync`, `setApp`, `gameAction`, and `leave`. It stores active participants, the current app, browser config, and authoritative game state in the `gather-room-state` Blobs store. The endpoint falls back to process memory for local development without Blobs credentials.
- Presence expires after 45 seconds. The app polls game rooms every 1.8 seconds and the Hub / browser every 12 seconds; polling pauses while the tab is hidden and syncs immediately when it becomes visible.
- Color Clash responses show each player their own cards and only opponent hand counts.
- Connect Four, Color Clash, and Ludo validate turns and moves in the room-state function.

## Virtual browser

Only a Hub action that selects `browser` calls `POST /.netlify/functions/session`. The function checks same-origin requests, reuses room-tagged sessions, caps active VMs at two, and configures region, uBlock, 30 FPS, smooth quality, and bounded timeouts. Closing the browser from the sidebar deletes the Hyperbeam session before returning everyone to the Hub.

## Deploy to Netlify

Set `HB_API_KEY` in the Netlify environment, deploy the repository, and keep `netlify.toml`'s Vite target-port configuration. `public/robots.txt` and the page's `noindex, nofollow` metadata keep the private app out of search indexing.
