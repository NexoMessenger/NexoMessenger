# Public web deployment

## Free public solo build (GitHub Pages)

The public repository `NexoMessenger/NexoMessenger` already has GitHub Pages configured. Its root workflow (`../.github/workflows/deploy-pages.yml`) builds this project with `npm run build:pages` and places the offline-only game under `/kust/`, while leaving NEXO Messenger at the site root.

After the Kust changes are merged into `main` and the Pages workflow succeeds, the game will be available at:

`https://nexomessenger.github.io/NexoMessenger/kust/`

No extra hosting account, backend, or secrets are needed. The offline-only build hides the Test server UI and starts a local single-player game; saves remain in that browser on that device, with no shared online world. Vite uses relative paths so the build works under the repository subpath.

## Multiplayer server

Kust is a single-origin web app: `server/index.js` serves the built client and the multiplayer WebSocket endpoint from the same host. The client automatically uses `ws://` for local HTTP and `wss://` for an HTTPS deployment, so no separate frontend URL or WebSocket URL is needed.

GitHub Pages cannot run the Node/WebSocket backend. For multiplayer and shared server-side saves, use the container image below on a host with WebSocket support and persistent storage.

## Container image

The included `Dockerfile` builds `dist/`, then packages it with the Node WebSocket server. Build and run it locally with Docker:

```sh
docker build -t kust-game .
docker run --rm -p 8100:8080 -v kust-world:/data kust-game
```

Open `http://localhost:8100`. The named volume keeps the world save across restarts.

## Hosting requirements

Use a host that can run a long-lived Node/Docker web service, supports WebSocket upgrades, and provides persistent storage. Static-only hosting (for example, a static pages service) is not enough for multiplayer or server-side saves.

Configure the service to:

- build from this directory using the `Dockerfile`;
- route public HTTP/HTTPS traffic to the container port supplied through `PORT` (the image defaults to `8080`);
- mount a persistent volume at `/data` (the image sets `KUST_DATA_DIR=/data`);
- preserve WebSocket `Upgrade` connections on the same public hostname;
- terminate TLS so browser clients can connect with `wss://`.

The root path `/` can be used for a basic health check. The app stores its save as `/data/world.json` in the container. If the host has no persistent volume, worlds may reset when the container is replaced.

## Public access warning

The current test server has no account system or invite allowlist. Anyone who can reach the deployed URL can attempt to join the same world. Add access control and operational limits before treating a public deployment as a private or production server.

The Arena preview URL is not a public deployment URL; Arena's gateway requires its own traffic-access header. The Docker image is the portable artifact to deploy on a host you control. No hosting account or public URL is configured in this repository yet.
