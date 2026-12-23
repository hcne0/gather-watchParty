# Gather multiplayer games

Gather rooms open on the shared Activity Hub. Members can launch the on-demand virtual browser or start a real room-wide match. Game state and legal moves are owned by `netlify/functions/room-state.js`.

## Available games

- **Connect Four** — server-validated alternating moves, win-line highlight, match score, and restart.
- **Color Clash** — original UNO-style game with four colors, number cards, Skip, Reverse, Draw +2, Wild, and Wild +4; the server enforces turns and rules. Each player receives their own full hand while other hands are redacted to counts.
- **Ludo** — 2–4 players, four tokens each, yard exits on six, exact home finish, safe cells, captures, bonus turns, and restart.

## Room sync

The shared room record stores participants, `activeApp`, browser settings, and full authoritative game state. Participants expire after 45 seconds. The client polls games every 1.8 seconds and the Hub or browser every 12 seconds; it pauses in hidden tabs and syncs immediately on return. Netlify Blobs is used when available, with a process-memory fallback for local Netlify Dev.

Pong/table tennis and the requested Chicken Invaders co-op idea are not included as live games. Fast action needs a dedicated low-latency transport; official game links need platform/version support checked before adding.
