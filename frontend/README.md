# PLEXA frontend

The web interface of PLEXA, a research prototype of a smart city digital twin and cascading resilience engine. It is built with Next.js, React and TypeScript.

## Run it

You need Node.js 22.18 or newer (tested with 24.20).

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev -- --port 3001
```

Open <http://localhost:3001>. On macOS or Linux, type `npm` instead of `npm.cmd`.

The Overview works on its own. The Hurricane Ida replay also needs the backend, see [Backend](#backend).

| Command | What it does |
| --- | --- |
| `npm.cmd run dev` | Starts the app for development |
| `npm.cmd run build`, then `npm.cmd run start` | Builds and runs the production version |
| `npm.cmd test` | Runs the automated tests in `tests/` |
| `npm.cmd run lint` | Checks the code style |
| `npm.cmd run typecheck` | Checks the types and every internal link |

With Next.js 16.4.4, the first `build` stops with a security notice. Running it again completes the build. `npm audit` names 16.5.3 as the fixed version.

There are no environment variables yet.

## Pages

| Page | Address | State |
| --- | --- | --- |
| Overview | `/` | Finished |
| Route Intelligence | `/route-intelligence` | Interim page. It opens without a scenario, and the user picks one |
| Hurricane Ida replay | `/route-intelligence/ida` | Works with the backend. The old address `/ida` leads here |
| Research & Evaluation | `/research` | Interim page. It shows no figures until the backend provides them |
| Integration demo | `/integration-demo` | Test page with synthetic data, not in the menu |

## Where things are

```text
public/images/     pictures
src/
  app/             one folder per address; each page.tsx only opens a page from features/
  features/        the pages themselves, one folder per feature
  components/      pieces that several pages share
    common/        buttons, cards, icons, labels
    layout/        header, navigation, page width and titles
    maps/          the city map
  config/          page addresses and menu
  hooks/           shared React hooks
  services/        requests to the backend and checks on its answers
  styles/          design tokens and base styles
  types/           shared types
tests/             automated tests
```

### The Overview, from top to bottom

| What you see | File |
| --- | --- |
| Dark bar at the top of every page | `src/components/layout/AppHeader.tsx` |
| Menu links and the highlighted page | `src/components/layout/MainNavigation.tsx` |
| Label on the right of the bar | `src/components/layout/PageModeLabel.tsx` |
| Page title and “Research prototype” | `src/components/layout/PageHeader.tsx` |
| Dark panel with the main button | `src/features/overview/components/PlatformHero.tsx` |
| Animated diagram | `src/features/overview/components/CrossDomainVisual.tsx` |
| Four architecture cards | `src/features/overview/components/ArchitectureFlow.tsx` |
| Three cards at the bottom | `src/features/overview/components/PrototypeAccess.tsx` |
| The order of these sections | `src/features/overview/OverviewPage.tsx` |

### How the animation works

1. `src/features/overview/signal-flow.ts` holds the story: where the four domains sit, who signals whom, and how long each step takes.
2. `src/features/overview/hooks/useSignalFlow.ts` moves to the next step with a timer. The timer stops when the tab is hidden, when the user leaves the page, and when the device asks for reduced motion.
3. `CrossDomainVisual.tsx` draws the current step, and `CrossDomainVisual.module.css` does the movement.

It illustrates the planned architecture. It uses no live or modelled data.

### Rules that keep it tidy

- Colours, text sizes and spacing come from `src/styles/tokens.css`. Changing a value there changes every page.
- Page addresses come from `src/config/navigation.ts`. The type check fails if an address has no page.
- A component keeps its styles beside it, in a `.module.css` file with the same name.
- A piece that only one page uses stays in that page's folder under `features/`.
- Do not create a folder named `src/pages`. Next.js reserves that name.

`src/styles/dashboard.css` is the exception. It holds the older styles of the Ida replay until the Route Intelligence design is final.

## Backend

The Ida replay uses the service in `backend/src/plexa/cascading/`. Its README explains how to start it. The Ida data files are private and not in Git.

The browser calls `/api/ida/...`, and `next.config.ts` forwards each request to `http://127.0.0.1:8000`.

| Used for | Backend request | File |
| --- | --- | --- |
| Incident reports | `GET /api/v1/incidents` | `src/features/route-intelligence/IdaDashboard.tsx` |
| Road points near a pin | `GET /api/v1/endpoint-candidates` | `src/services/routes/api.ts` |
| Route comparison | `POST /api/v1/routes` | `src/services/routes/api.ts` |

Every answer is checked against a schema before it is shown.

## Known limitations

- Route Intelligence has no citywide workspace yet.
- Research & Evaluation is not connected. The backend has no address for evaluation results.
- The backend address is written in `next.config.ts` instead of an environment variable.
- The 2024 scenario is not available in the frontend.
- The map needs an internet connection for its OpenStreetMap background.
- Incident reports are unverified. A report or rule match does not prove a hazard or a closed road.
- The city picture on the Overview is an illustration, not a photograph of the storm.
