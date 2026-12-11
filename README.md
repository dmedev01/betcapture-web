# Bet Capture — Terminal agent

Interactive mock-up of the Bet Capture point-of-sale terminal used by betting agents (PMU-Mali, LONACI, PMUC). It runs entirely in the browser: the server, printer and network are simulated, so no backend or credentials are needed.

Built with Next.js 16, React 19, Tailwind CSS 4 and shadcn/ui.

## Requirements

- [Node.js](https://nodejs.org) 20.9 or newer (24 LTS recommended)
- [pnpm](https://pnpm.io). The exact version is pinned in `package.json`; enable it with Corepack:

  ```bash
  corepack enable
  ```

## Clone and run

```bash
git clone https://github.com/dmedev01/betcapture-web.git
cd betcapture-web
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

To use another port: `pnpm dev --port 4000`.

No environment variables are required.

## Production build

```bash
pnpm build
pnpm start
```

## Using the demo

The panel next to the terminal (the **DÉMO** button on small screens) lets you:

- switch the operator (PMU-Mali, LONACI, PMUC)
- change the terminal screen size
- choose how the server answers the next validation (accepted, insufficient balance, race closed, printer out of paper, network lost)

Demo codes:

| Where | Code |
| --- | --- |
| Caisse and Opérations | `1357` |
| PARAMETRES → Configuration Serveur (technician) | `9007` |

Sample winning tickets are listed in the demo panel.

## Project structure

```
app/                 Next.js App Router entry (layout, page, global styles)
components/pos/      Terminal screens (home, PMU, Loto, Millionnaire, Caisse, Opérations, ...)
components/ui/       shadcn/ui primitives
lib/                 Simulated data and business rules (operators, races, vouchers, ...)
public/              Operator logos and static assets
```
