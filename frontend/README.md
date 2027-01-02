# PLEXA frontend

The web interface of PLEXA, a research prototype of a smart city digital twin and cascading resilience engine. It is built with Next.js, React and TypeScript.

## Run it

[SETUP.md](SETUP.md) explains everything from zero, for Windows and Mac, including the backend. This is the short version for the website alone. You need Node.js 22.18 or newer (tested with 24.20).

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
| `npm.cmd run test:browser` | Builds the site and tests it in a real browser, see [Tests](#tests) |
| `npm.cmd run test:demo` | Rehearses the presentation with the real backend |
| `npm.cmd run lint` | Looks for likely mistakes in the code |
| `npm.cmd run typecheck` | Checks the types and every internal link |
| `npm.cmd run format` | Formats the code with Prettier. `format:check` only reports |
| `npm.cmd audit` | Lists known security problems in the packages |

GitHub runs the same checks on every pull request that changes the frontend, and the browser tests in three browser engines. The steps are in `.github/workflows/frontend.yml`, and the result appears at the bottom of the pull request. When the setup guide or a package changes, GitHub also follows the guide on two Macs, see `.github/workflows/setup-guide.yml`.

## Pages

| Page | Address | State |
| --- | --- | --- |
| Overview | `/` | Finished |
| Route Intelligence | `/route-intelligence` | The map of the whole city, without a scenario |
| Hurricane Ida replay | `/route-intelligence/ida` | 48 hours on the same map, with the backend. The old address `/ida` leads here |
| Research & Evaluation | `/research` | How well the mobility model works. It shows figures only if the backend sends them |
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
tests/             tests of the rules, without a browser
browser-tests/     tests of the finished site in a real browser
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

`src/features/route-intelligence/RouteWorkspace.tsx` connects everything on this page. In the first table, the files are in `src/features/route-intelligence/components/` unless a longer path is given.

| What you see | File |
| --- | --- |
| Route planner on the left | `planner/RoutePlanner.tsx`, with `EndpointField.tsx` and `RoadPointOptions.tsx` |
| Card “Climate & mobility” | `ClimateMobilityCard.tsx` |
| Label and messages above the map | `MapStatus.tsx` and `MapNotice.tsx` |
| Timeline at the bottom | `ReplayTimeline.tsx` |
| Panel on the right, with its three tabs | `AnalysisPanel.tsx` |
| Tab “Comparison” | `comparison/RouteComparison.tsx` |
| … the dark box with the percentage | `comparison/CostResult.tsx` |
| … the cost bars | `comparison/CostBreakdown.tsx` |
| Tab “Replay trend” | `trend/ReplayTrend.tsx`, with the chart in `trend/CostChart.tsx` |
| Tab “Evidence” | `evidence/ReportEvidence.tsx`, with `IncidentList.tsx` and `IncidentDetails.tsx` |
| … the chart of new reports | `evidence/ReportArrivals.tsx` |
| Choosing an hour inside a chart | `charts/HourChart.tsx` |
| The map | `src/components/maps/CityMap.tsx`, with one file per layer in `layers/` |
| Map buttons, layers, search and legend | `src/components/maps/controls/` |
| Where each panel stands, also on small screens | `src/features/route-intelligence/RouteWorkspace.module.css` |

| What happens behind it | File |
| --- | --- |
| The replay hour, and playing | `hooks/useReplayClock.ts` |
| The reports of this hour | `hooks/useIncidentReports.ts` |
| The route comparison of this hour, and of all hours | `hooks/useRouteComparison.ts` |
| The reports behind a road warning | `hooks/useReportLookup.ts` |
| How many reports there were at each hour | `hooks/useReportCounts.ts` |
| Choosing start and destination | `hooks/useRoutePlanner.ts` |
| The 250 m limit, and “not twice the same point” | `route-planning.ts` |
| The sentences that explain a result | `cost-texts.ts` |
| The numbers and lines of the cost chart | `cost-history.ts` |
| All of the replay together | `hooks/useReplay.ts` |
| Moving the map into the space between the panels | `src/components/maps/useMapView.ts` |
| Name, dates, hours and examples of a scenario | `src/features/scenarios/scenarios.ts` |

### Research & Evaluation, from top to bottom

`src/features/research/ResearchPage.tsx` holds the order of the parts. The files in the first table are in `src/features/research/components/`.

| What you see | File |
| --- | --- |
| Title and “Back to operations map” | `src/components/layout/PageHeader.tsx` |
| Dark panel with the main figure | `MainFinding.tsx` |
| Chart “Traffic estimate error” | `ErrorChart.tsx` |
| Chart “Prediction interval reliability” | `CoverageChart.tsx` |
| Orange box with the limits | `Limitations.tsx` |
| Three cards about the other evidence | `EvidenceNotes.tsx` |
| Table with the exact values | `BenchmarkTable.tsx` |
| White panel around the charts and the table | `ResearchPanel.tsx` |

| What happens behind it | File |
| --- | --- |
| Loading the results, and what to do without them | `hooks/useEvaluations.ts` |
| Names and order of the tests and models, and the agreed range | `evaluation.ts` |
| The sentences about limits and changes | `texts.ts` |
| The request, and the fields that the answer needs | `src/services/evaluations/` |

No figure is stored in the frontend. The limits are also read from the results: if a better model reaches the agreed range, that limit disappears by itself.

Every test trains its own model, so the main figure usually does not belong to the model that feeds the map. The dark panel says this in every case (“Model behind the map”), and the limits explain it. If the backend does not name the model, the page says that too.

### Where the numbers in the panels come from

The page calculates no route costs. It shows what the backend sends, and works out only percentages and differences.

| What you see | Value in the answer of the backend |
| --- | --- |
| Distance, modeled cost, traffic coverage | `distance_m`, `routing_cost_m` and `traffic_coverage` of each route |
| The large percentage | (shortest cost − recommended cost) ÷ shortest cost × 100, in `src/services/routes/costs.ts` |
| Cost bars | `distance_m` and the three values in `penalties_m` |
| Linked reports | `safety_warnings`. Each report is then loaded by its ID |
| Flood alerts and flood score | `climate_alert` and `climate_flood_report_score` of each road section |
| Vehicles per hour | `estimated_vehicles_per_hour` of each road section. The busiest section of a street counts |
| New reports per hour | The number of reports at one hour minus the number at the hour before |

Modeled cost is measured in equivalent metres: the distance plus penalties for traffic, missing traffic data and road warnings. It is not travel time.

### The two examples

| Example | Road points | What it shows |
| --- | --- | --- |
| Church Avenue | `0018022` to `9033797` | Road warnings. Both routes cost the same until hour 22. At hour 23 the recommended route costs 15.9% less, and from hour 24 on 28.7% less. These streets have no traffic estimates |
| Ocean Parkway | `0087862` to `0016623` | Traffic estimates. They cover 92% of both routes and make the side road cheaper than the main road in every hour: 19.2% at hour 23, and at least 2.6%. There are no road warnings |

Both are ordinary requests to the backend. The frontend stores only the road points, never a result.

### How the replay keeps its data together

1. `useReplayClock.ts` turns the hour into a moment. Hour 23 becomes `2021-09-02T02:00:00Z`, which is 10 PM in New York.
2. The reports and the route comparison ask the backend for that same moment. The reports go first, because a comparison takes 2 to 3 seconds.
3. `src/hooks/useRequests.ts` sends one request at a time and cancels requests that are no longer needed. It keeps every answer under its hour, so a late answer never appears at another hour.
4. The next hour is loaded ahead. While the replay plays, it waits until that data has arrived.
5. The map, the panels and both charts read the same hour and the same answers. A click in a chart changes the hour for the whole page.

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

The Ida replay uses the service in `backend/src/plexa/cascading/`. [SETUP.md](SETUP.md#4-start-the-backend) explains how to start it. The Ida data files are private and not in Git.

The backend needs about half a minute to start, and its first answer takes another 10 to 15 seconds. Open the replay once before a demonstration.

### How a page gets its data

1. The page calls a function such as `fetchIncidents()`. It knows which address and values the backend expects.
2. That function calls `requestJson()` in `src/services/api-client.ts`, which every request goes through. It sends the request, stops waiting after 25 seconds, and checks the answer against a schema.
3. The browser only talks to this website, at `/api/v1/...`. `next.config.ts` passes the request on to the backend address in `.env.local`.
4. If something fails, `api-client.ts` turns it into a message, and the page shows it.

### How a page knows that the backend is ready

1. The replay and Research & Evaluation call the hook in `src/hooks/useBackendReadiness.ts`. The replay also names its scenario, `ida`.
2. The hook asks the health check of the backend. For the replay, the data of the scenario has to be ready. For Research & Evaluation, any answer is enough. The requests are in `src/services/health/api.ts`.
3. While the backend is off or still starting, the hook asks again every 3 seconds. After two minutes it stops, and the page shows **Try again**.
4. Once the backend is ready, the checks stop and the page loads its data. It sends no other request before that.

| Used for | Backend request | File |
| --- | --- | --- |
| Is the backend ready? | `GET /health` | `src/services/health/api.ts` |
| Incident reports | `GET /api/v1/incidents` | `src/services/incidents/api.ts` |
| Road points near a pin | `GET /api/v1/endpoint-candidates` | `src/services/routes/api.ts` |
| Route comparison | `POST /api/v1/routes` | `src/services/routes/api.ts` |
| Evaluation results | `GET /api/v1/evaluations` | `src/services/evaluations/api.ts` |

| Message on the page | What happened |
| --- | --- |
| The PLEXA backend is not running, or it is still starting. | Next.js could not reach the backend |
| … Trying again… | The page is waiting for the backend and asks again by itself |
| The PLEXA backend is running, but data for this scenario is missing: … | The backend did not find the data it names. Check the paths in its settings file |
| The PLEXA backend is running, but it could not load the road network. | The backend found the files but could not use them. Its terminal shows the reason |
| The PLEXA backend took too long to answer. | No answer within 25 seconds |
| The PLEXA backend is running, but its data is not available. | The backend answered with error 503 |
| Evaluation results are not connected yet | This version of the backend does not know the address. It answered with error 404 |
| The PLEXA backend did not accept the request. | The backend answered with another 4xx error |
| The PLEXA backend ran into a problem. | The backend answered with error 500 |
| The PLEXA backend sent an answer this page cannot read. | The answer does not match the schema |
| The connection to this website was lost. | The browser could not reach the website itself |

### The answer to `GET /api/v1/evaluations`

The backend does not have this address yet. Until it does, the page says so and shows no figures. The page reads the following format. The rows keep the column names of the files in `outputs/mobility/gradient_boosted_v1/`, and more columns do no harm. All numbers in this example are made up.

```json
{
  "model_version": "gradient_boosted_v1",
  "unit": "vehicles per hour",
  "tests": {
    "unseen_roads": "One sentence that explains this test."
  },
  "served_scenario": "time",
  "all_models_metrics": [
    {
      "scenario": "unseen_roads",
      "baseline": "B3_gradient_boosted",
      "n_rows": 2000,
      "n_segments": 20,
      "mae": 15.0,
      "coverage_80": 0.6
    }
  ],
  "paired_comparison": [
    {
      "scenario": "unseen_roads",
      "reference_baseline": "B2_road_scaled",
      "candidate": "B3_gradient_boosted",
      "mae_improvement_b1_minus_b2": 5.0,
      "mae_reduction_percent": 25.0,
      "ci95_lower": 2.0,
      "ci95_upper": 8.0
    }
  ],
  "benchmark_checks": {
    "coverage_target": 0.8,
    "coverage_tolerance": 0.05
  }
}
```

`all_models_metrics` needs one row for each model in each test, and `paired_comparison` one row for each comparison. `served_scenario` names the test whose model makes the traffic estimates on the map, because every test trains its own model. If it is missing, the page says that the model behind the map is not named. A missing value is `null`, never 0. If the format changes, only `src/services/evaluations/schema.ts` and `src/features/research/evaluation.ts` have to follow.

## Tests

There are two kinds. The tests in `tests/` check single rules in a few seconds, for example the 250 m limit. The tests in `browser-tests/` open the finished site in a real browser and use it like a person: they click, type, drag and read what is on the page.

| File in `browser-tests/` | What it checks |
| --- | --- |
| `pages.spec.ts` | Every page opens. The menu and the buttons of the Overview lead to the right place |
| `replay.spec.ts` | Both examples, moving through the hours, playing, reports, the cost chart, map layers. The compared hours stay while other pages are open |
| `own-route.spec.ts` | Choosing two points on the map, with the mouse and with the keyboard alone |
| `problems.spec.ts` | What the page says when the backend is off, slow or wrong, and how it recovers. Late answers never appear at another hour |
| `research.spec.ts` | The evaluation results: figures, limits, length of the bars, table, and the page without results |
| `screen-sizes.spec.ts` | Seven sizes from 320 to 1920 px. Nothing sticks out, no panel covers another one, no text is smaller than 11 px |
| `accessibility.spec.ts` | Contrast, names and labels (with axe-core), keyboard use, less motion |
| `demonstration.spec.ts` | Both examples with the real backend, and the results that the team approved. Then the charts of all 48 hours, and whether all panels show the same hour |
| `demonstration-results.spec.ts` | Research & Evaluation against the answer of the real backend: every value, interval and limit, and the model version. Without an answer, the page must not show a figure |

All of them except the last two work without the backend, because the Ida data is private and GitHub does not have it. `support/stand-in-backend.ts` answers in its place. The answers are made up in `support/made-up-answers.ts`, from the two example files of the contract between backend and frontend, and in `support/made-up-evaluations.ts`. Their numbers are small and round, so nobody can take them for results.

`playwright.config.ts` holds the settings. On Windows the tests use the installed Edge. GitHub uses Chromium (the engine of Chrome, Edge and Opera), Firefox and WebKit (the engine of Safari). If a test fails there, the run offers a report with pictures for download.

## Known limitations

- Comparing routes and showing reports needs a scenario. The city view shows the streets and lets the user choose two road points.
- Rainfall is marked “Not available yet”, and so is traffic for the whole city. The backend does not send this data.
- Climate and traffic estimates appear only for the streets of the compared routes. Traffic is a typical volume from the mobility model, not a measurement from the storm. The flood score is not a probability.
- The backend compares one hour at a time. The tab “Replay trend” and the amber marks on the timeline therefore start with the hours that were opened. **Compare all hours** loads the rest in about two minutes. The results stay until the page is reloaded.
- For the same reason, the tab “Evidence” counts the reports with one small request per hour.
- Research & Evaluation waits for an address of the backend. Until then it shows no figures, only what the evidence in PLEXA means.
- The 2024 scenario is not available in the frontend.
- Street names and buildings on the map need an internet connection.
- Incident reports are unverified. A report or rule match does not prove a hazard or a closed road.
- The city picture on the Overview is an illustration, not a photograph of the storm.
