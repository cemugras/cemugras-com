# cemugras.com

Personal website of Cem Ugras, built with [Next.js](https://nextjs.org), TypeScript and Tailwind CSS.

Live: https://cemugras.com

## Tools

| Page | Route | Description |
|------|-------|-------------|
| What is my IP | `/tools/my-ip` | Public IPv4 and IPv6 addresses, provider and approximate location on a map |
| Earthquakes | `/tools/earthquakes` | Latest earthquakes in Turkey and nearby on a map and list, from AFAD or Kandilli |
| Game Server Ping | `/tools/game-ping` | Latency to game server regions, or to CS2, Valorant, LoL and PUBG servers |

### What is my IP

Visitor details (ISP, ASN, city, coordinates) come from Cloudflare's request metadata,
so no third-party IP lookup API is used. The browser checks `ipv4.icanhazip.com` and
`ipv6.icanhazip.com` to show both IPv4 and IPv6 addresses. The same details are
available as JSON at `/api/ip`.

### Earthquakes

Visitors can choose between [AFAD](https://deprem.afad.gov.tr) (last 7 days) and
[Kandilli Observatory](http://www.koeri.boun.edu.tr) (latest 500 events). Results are
cached for a minute on the server and are available as JSON at
`/api/earthquakes?source=afad` or `/api/earthquakes?source=kandilli`.

### Game Server Ping

Browsers can't ping game servers directly, so latency is measured with small HTTPS
requests. The general view and PUBG use AWS regions through their public
`dynamodb.<region>.amazonaws.com/ping` endpoints. CS2, Valorant and League of Legends
server cities are measured through Speedtest servers in the same city, listed in
`src/lib/ping-hosts.json`. Run `npm run update:ping-hosts` to refresh that list.

## Development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 in the browser.

| Command                     | Description                                                     |
|-----------------------------|-----------------------------------------------------------------|
| `npm run dev`               | Start the development server                                    |
| `npm run build`             | Build for production                                            |
| `npm run start`             | Run the production build locally                                |
| `npm run lint`              | Run ESLint                                                      |
| `npm run preview`           | Build and run the site locally on the Cloudflare Workers runtime |
| `npm run deploy`            | Build and deploy to Cloudflare Workers manually                 |
| `npm run update:ping-hosts` | Refresh the Speedtest servers used by the ping page             |

## Deployment

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare).
Every push to `master` is built and deployed automatically with Cloudflare Workers Builds.

> Next.js is pinned to 16.4.x until `@opennextjs/cloudflare` supports 16.5.

## Project Structure

```
src/
  app/          Routes, API routes, layout, global styles and icons
  components/   Shared UI components
  lib/          Site config, data sources and helpers
scripts/        Maintenance scripts
```

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Game icons from [Simple Icons](https://simpleicons.org)
- Earthquake data from AFAD and Kandilli Observatory

The previous Angular version of the site is available in the git history, before the
`Migrated project from Angular to Next.js` commit.
