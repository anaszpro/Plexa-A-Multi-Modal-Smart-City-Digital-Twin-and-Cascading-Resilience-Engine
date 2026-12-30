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

The Overview and the city map work on their own. Choosing road points and the Hurricane Ida replay also need the backend, see [Backend](#backend).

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
| Route Intelligence | `/route-intelligence` | The map of the whole city, without a scenario |
| Hurricane Ida replay | `/route-intelligence/ida` | 48 hours on the same map, with the backend. The old address `/ida` leads here |
| Research & Evaluation | `/research` | Interim page. It shows no figures until the backend provides them |
| Integration demo | `/integration-demo` | Test page with synthetic data, not in the menu |

## Where things are

```text
public/
  data/            the drawn map of New York City
  images/          pictures
src/
  app/             one folder per address; each page.tsx only opens a page from features/
  features/        the pages themselves, one folder per feature
  components/      pieces that several pages share
    common/        buttons, cards, icons, labels
    layout/        header, navigation, page width and titles
    maps/          the city map, its layers and its buttons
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

### Route Intelligence, part by part

`src/features/route-intelligence/RouteWorkspace.tsx` connects everything on this page. In the first table, files without a folder are in `src/features/route-intelligence/components/`.

| What you see | File |
| --- | --- |
| Route planner on the left | `RoutePlanner.tsx`, with `EndpointField.tsx` and `RoadPointOptions.tsx` |
| Label and messages above the map | `MapStatus.tsx` and `MapNotice.tsx` |
| Timeline at the bottom | `ReplayTimeline.tsx` |
| Panel on the right | `AnalysisPanel.tsx` |
| Its tab “Comparison” | `RouteComparison.tsx` |
| Its tab “Evidence” | `ReportEvidence.tsx`, with `IncidentList.tsx` and `IncidentDetails.tsx` |
| The map | `src/components/maps/CityMap.tsx`, with one file per layer in `layers/` |
| Map buttons, layers, search and legend | `src/components/maps/controls/` |
| Where each panel stands, also on small screens | `src/features/route-intelligence/RouteWorkspace.module.css` |

| What happens behind it | File |
| --- | --- |
| The replay hour, and playing | `hooks/useReplayClock.ts` |
| The reports of this hour | `hooks/useIncidentReports.ts` |
| The route comparison of this hour | `hooks/useRouteComparison.ts` |
| Choosing start and destination | `hooks/useRoutePlanner.ts` |
| The 250 m limit, and “not twice the same point” | `route-planning.ts` |
| All of the replay together | `hooks/useReplay.ts` |
| Moving the map into the space between the panels | `src/components/maps/useMapView.ts` |
| Name, dates, hours and prepared example of a scenario | `src/features/scenarios/scenarios.ts` |

### How the replay keeps its data together

1. `useReplayClock.ts` turns the hour into a moment. Hour 23 becomes `2021-09-02T02:00:00Z`, which is 10 PM in New York.
2. The reports and the route comparison ask the backend for that same moment. The reports go first, because a comparison takes 2 to 3 seconds.
3. `src/hooks/useRequests.ts` sends one request at a time and cancels requests that are no longer needed. It keeps every answer under its hour, so a late answer never appears at another hour.
4. The next hour is loaded ahead. While the replay plays, it waits until that data has arrived.

The page calculates no costs. It shows the numbers of the backend, and works out only how many percent lower one is than the other (`src/services/routes/costs.ts`).

### Where the city map comes from

PLEXA draws the city itself from `public/data/nyc-map.json`: water, boroughs, streets and highways. The file was made once from the map data in the approved design. Its sources are the Digital City Map of the New York City Department of City Planning, a [street file from 2015](https://github.com/giswqs/geodemo) and [borough outlines](https://github.com/dwillis/nyc-maps).

Close up, a pale OpenStreetMap layer adds street names and buildings. It needs the internet. Without it, the drawn streets stay.

The map is only a picture. The backend calculates routes on its own road network.

### Rules that keep it tidy

- Colours, text sizes and spacing come from `src/styles/tokens.css`. Changing a value there changes every page.
- The same file sets the smaller titles and spaces for laptop screens, and the larger text for tablets and phones.
- Page addresses come from `src/config/navigation.ts`. The type check fails if an address has no page.
- A component keeps its styles beside it, in a `.module.css` file with the same name.
- A piece that only one page uses stays in that page's folder under `features/`.
- Do not create a folder named `src/pages`. Next.js reserves that name.

## Backend

The Ida replay uses the service in `backend/src/plexa/cascading/`. Its README explains how to start it. The Ida data files are private and not in Git.

The backend needs about half a minute to start, and its first answer takes another 10 to 15 seconds. Open the replay once before a demonstration.

### How a page gets its data

1. The page calls a function such as `fetchIncidents()`. It knows which address and values the backend expects.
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

- Comparing routes and showing reports needs a scenario. The city view shows the streets and lets the user choose two road points.
- The layers “Rainfall” and “Traffic estimates” are marked “Not available yet”. The backend does not send this data for the city.
- The amber marks on the timeline cover only the hours that were opened so far, because every comparison takes 2 to 3 seconds.
- Research & Evaluation is not connected. The backend has no address for evaluation results.
- The 2024 scenario is not available in the frontend.
- Street names and buildings on the map need an internet connection.
- Incident reports are unverified. A report or rule match does not prove a hazard or a closed road.
- The city picture on the Overview is an illustration, not a photograph of the storm.
