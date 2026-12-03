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
- [ ] What is My IP page & map
- [ ] Earthquakes page
- [ ] Game server ping page
- [ ] Language support (TR/EN)
- [ ] Cloudflare deployment

The previous Angular version of the site is kept on the `master` branch.
