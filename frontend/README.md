# PLEXA frontend

The web interface of PLEXA, a research prototype of a smart city digital twin and cascading resilience engine. It is built with Next.js, React and TypeScript.

## Run it

You need Node.js 22.18 or newer (tested with 24.20).

```powershell
cd frontend
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev -- --port 3001
```

Open <http://localhost:3001>. On macOS or Linux, type `npm` instead of `npm.cmd` and `cp` instead of `Copy-Item`.

The `Copy-Item` line is needed only once. It creates your own settings file, which Git ignores:

| Setting | Meaning |
| --- | --- |
| `PLEXA_API_URL` | The address of the PLEXA backend. After a change, restart `npm.cmd run dev` or build again |

The Overview works on its own. The Hurricane Ida replay also needs the backend, see [Backend](#backend).

| Command | What it does |
| --- | --- |
| `npm.cmd run dev` | Starts the app for development |
| `npm.cmd run build`, then `npm.cmd run start` | Builds and runs the production version |
| `npm.cmd test` | Runs the automated tests in `tests/` |
| `npm.cmd run lint` | Looks for likely mistakes in the code |
| `npm.cmd run typecheck` | Checks the types and every internal link |
| `npm.cmd run format` | Formats the code with Prettier. `format:check` only reports |
| `npm.cmd audit` | Lists known security problems in the packages |

GitHub runs the same checks on every pull request that changes the frontend. The steps are in `.github/workflows/frontend.yml`, and the result appears at the bottom of the pull request.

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
- The same file sets the smaller titles and spaces for laptop screens, and the larger text for tablets and phones.
- Page addresses come from `src/config/navigation.ts`. The type check fails if an address has no page.
- A component keeps its styles beside it, in a `.module.css` file with the same name.
- A piece that only one page uses stays in that page's folder under `features/`.
- Do not create a folder named `src/pages`. Next.js reserves that name.

`src/styles/dashboard.css` is the exception. It holds the older styles of the Ida replay until the new map workspace replaces them.

## Backend

The Ida replay uses the service in `backend/src/plexa/cascading/`. Its README explains how to start it. The Ida data files are private and not in Git.

The backend needs about half a minute to start, and its first answer takes another 10 to 15 seconds. Open the replay once before a demonstration.

### How a page gets its data

1. The page calls a function such as `fetchIdaIncidents()`. It knows which address and values the backend expects.
2. That function calls `requestJson()` in `src/services/api-client.ts`, which every request goes through. It sends the request, stops waiting after 25 seconds, and checks the answer against a schema.
3. The browser only talks to this website, at `/api/v1/...`. `next.config.ts` passes the request on to the backend address in `.env.local`.
4. If something fails, `api-client.ts` turns it into a message, and the page shows it.

### How a page knows that the backend is ready

1. The replay calls `useBackendReadiness("ida")`, a hook in `src/hooks/useBackendReadiness.ts`.
2. The hook asks the health check of the backend whether the data for this scenario is ready. The requests are in `src/services/health/api.ts`.
3. While the backend is off or still starting, the hook asks again every 3 seconds. After two minutes it stops, and the page shows **Try again**.
4. Once the backend is ready, the checks stop and the page loads its data. It sends no other request before that.

| Used for | Backend request | File |
| --- | --- | --- |
| Is the backend ready? | `GET /health` | `src/services/health/api.ts` |
| Incident reports | `GET /api/v1/incidents` | `src/services/incidents/api.ts` |
| Road points near a pin | `GET /api/v1/endpoint-candidates` | `src/services/routes/api.ts` |
| Route comparison | `POST /api/v1/routes` | `src/services/routes/api.ts` |

| Message on the page | What happened |
| --- | --- |
| The PLEXA backend is not running, or it is still starting. | Next.js could not reach the backend |
| … Trying again… | The page is waiting for the backend and asks again by itself |
| The PLEXA backend is running, but data for this scenario is missing: … | The backend did not find the data it names. Check the paths in its settings file |
| The PLEXA backend is running, but it could not load the road network. | The backend found the files but could not use them. Its terminal shows the reason |
| The PLEXA backend took too long to answer. | No answer within 25 seconds |
| The PLEXA backend is running, but its data is not available. | The backend answered with error 503 |
| The PLEXA backend did not accept the request. | The backend answered with another 4xx error |
| The PLEXA backend ran into a problem. | The backend answered with error 500 |
| The PLEXA backend sent an answer this page cannot read. | The answer does not match the schema |
| The connection to this website was lost. | The browser could not reach the website itself |

## Known limitations

- Route Intelligence has no citywide workspace yet.
- Research & Evaluation is not connected. The backend has no address for evaluation results.
- The 2024 scenario is not available in the frontend.
- The map needs an internet connection for its OpenStreetMap background.
- Incident reports are unverified. A report or rule match does not prove a hazard or a closed road.
- The city picture on the Overview is an illustration, not a photograph of the storm.
