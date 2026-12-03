# cemugras.com

Personal website of Cem Ugras, built with [Next.js](https://nextjs.org), TypeScript and Tailwind CSS.

Live: https://cemugras.com

## Development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 in the browser.

| Command         | Description                      |
|-----------------|----------------------------------|
| `npm run dev`   | Start the development server     |
| `npm run build` | Build for production             |
| `npm run start` | Run the production build locally |
| `npm run lint`  | Run ESLint                       |
| `npm run preview` | Build and run the site locally on the Cloudflare Workers runtime |
| `npm run deploy`  | Build and deploy to Cloudflare Workers |
| `npm run update:ping-hosts` | Refresh the Speedtest servers used by the ping page |

## Deployment

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare).
Visitor details on the IP page (ISP, ASN, city, coordinates) come from Cloudflare's
request metadata, so no third-party IP lookup API is used. The browser checks
`ipv4.icanhazip.com` and `ipv6.icanhazip.com` to show both IPv4 and IPv6 addresses.

The IP details are also available as JSON at `/api/ip`.

The earthquakes page lets visitors choose between [AFAD](https://deprem.afad.gov.tr)
(last 7 days) and [Kandilli Observatory](http://www.koeri.boun.edu.tr) (latest 500 events).
Results are cached for a minute on the server and are also available as JSON at
`/api/earthquakes?source=afad` or `/api/earthquakes?source=kandilli`.

The game server ping page measures latency from the browser with small HTTPS requests,
since browsers can't ping game servers directly. The general view and PUBG use AWS
regions through their public `dynamodb.<region>.amazonaws.com/ping` endpoints. CS2,
Valorant and League of Legends server cities are measured through Speedtest servers in
the same city, listed in `src/lib/ping-hosts.json`. Run `npm run update:ping-hosts` to
refresh that list.

> Next.js is pinned to 16.4.x until `@opennextjs/cloudflare` supports 16.5.

## Project Structure

```
src/
  app/          Routes, layout and global styles
  components/   Shared UI components
  lib/          Site config and helpers
public/         Static assets
```

## Roadmap

- [x] Next.js setup
- [x] New home page
- [x] What is My IP page & map
- [x] Earthquakes page
- [x] Game server ping page
- [ ] Language support (TR/EN)
- [x] Cloudflare deployment

The previous Angular version of the site is kept on the `master` branch.
