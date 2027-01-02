# Set up PLEXA on a new computer

This guide starts from zero and ends with the Hurricane Ida replay running on your own computer. Every step has the commands for Windows and for Mac.

| Part | What you get | Needs |
| --- | --- | --- |
| [1](#1-get-the-code) and [2](#2-start-the-frontend) | The website with the Overview and the city map | Git and Node.js |
| [3](#3-prepare-the-backend-once) and [4](#4-start-the-backend) | The replay with reports and route comparison | Miniforge and the private Ida data |
| [5](#5-check-that-everything-works) | The automated tests | Nothing more |

The steps were tried on Windows 11, in a fresh copy of the project. One part was only calculated and not installed again: the Python environment of step 3. Nobody has run the Mac commands on a Mac yet.

**Programs to install first**

| Program | Download | Tested version |
| --- | --- | --- |
| Git | <https://git-scm.com> | 2.x |
| Node.js, 22.18 or newer | <https://nodejs.org> | 24.20 |
| Miniforge (Python for the backend) | <https://conda-forge.org/miniforge> | conda 26.9 |

After installing a program, open a new terminal window. The old one does not know it yet.

## 1. Get the code

Windows, in PowerShell:

```powershell
git clone --branch feature/frontend https://github.com/anaszpro/Plexa-A-Multi-Modal-Smart-City-Digital-Twin-and-Cascading-Resilience-Engine.git plexa
cd plexa
```

Mac, in Terminal: the same two commands.

This creates the folder `plexa`. The steps below call it “the project folder”.

## 2. Start the frontend

Windows, in PowerShell, from the project folder:

```powershell
cd frontend
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev -- --port 3001
```

Mac, in Terminal, from the project folder:

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev -- --port 3001
```

Open <http://localhost:3001>. The Overview and the city map work now. The replay says that the backend is not running, which is correct at this point.

`npm ci` and the copy of the settings file are needed only once. To stop the website, press Ctrl + C in its window.

## 3. Prepare the backend (once)

**Create its Python environment.** On Windows, open **Miniforge Prompt** from the Start menu. On a Mac, use Terminal. The command is the same and stays on one line:

```text
conda create -n plexa-backend -c conda-forge python=3.11 fastapi=0.165.0 uvicorn=0.54.0 pydantic=2.14.4 numpy=2.4.6 pandas=3.1.1 scipy=1.17.1 geopandas=1.2.0 shapely=2.2.0 pyproj=3.7.2 pyogrio=0.13.0 pyarrow=26.0.1 python-tzdata
```

It downloads about 200 MB. The backend was tested with exactly these versions, and conda-forge offers all of them for Macs as well.

**Get the Ida data.** It is private: the team gives it to you directly, never through GitHub. There are two folders, together about 200 MB. Put both next to each other into a folder **outside** the project folder:

```text
plexa-ida-data
├── ida-pre2024-approved441-v1      climate
└── plexa-ida-replay-assets-v1      roads, mobility and safety
```

**Create the settings file.** Open `plexa-ida-replay-assets-v1`, copy `cascading-api.example.json` and name the copy `cascading-api.local.json`. Change one line in the copy:

```json
"Climate Ida extension": "../ida-pre2024-approved441-v1",
```

The paths in this file start at the file itself, so the same file works on every computer.

## 4. Start the backend

Keep the website running and use a second window. Replace the two paths: the first one is the project folder, the second one is your settings file.

Windows, in Miniforge Prompt:

```bat
cd /d "C:\path\to\plexa"
conda activate plexa-backend
set "PYTHONPATH=%CD%\backend\src"
python -B -m plexa.cascading.api --config "C:\path\to\plexa-ida-data\plexa-ida-replay-assets-v1\cascading-api.local.json"
```

Mac, in Terminal:

```bash
cd "/path/to/plexa"
conda activate plexa-backend
export PYTHONPATH="$PWD/backend/src"
python -B -m plexa.cascading.api --config "/path/to/plexa-ida-data/plexa-ida-replay-assets-v1/cascading-api.local.json"
```

Wait up to a minute, then open <http://127.0.0.1:8000/health>. The backend is ready when the answer contains `"ida":{"state":"ready"`. The 2024 scenario says `assets_unavailable`, because its data does not belong to the two folders.

Now open <http://localhost:3001/route-intelligence/ida>. The first answer takes another 10 to 15 seconds. To stop the backend, press Ctrl + C in its window.

## 5. Check that everything works

From the folder `frontend`. On a Mac, type `npm` instead of `npm.cmd` and `npx` instead of `npx.cmd`.

| Command | What it checks | Backend |
| --- | --- | --- |
| `npm.cmd test` | The rules behind the pages | Not needed |
| `npm.cmd run test:browser` | All pages in a real browser, with made-up answers | Not needed |
| `npm.cmd run test:demo` | Both prepared examples with the real data: 15.9% and 28.7% for Church Avenue, 19.2% for Ocean Parkway | Has to run |

Both browser commands build the website first. On a laptop with 8 GB of memory, `test:browser` takes two to four minutes and `test:demo` about one. They use their own address, so the website from step 2 can keep running. Afterwards, `npx.cmd playwright show-report` opens a report. After `test:demo` it contains a picture of every step. These pictures show real report locations, so keep them private.

Windows uses the installed Edge. A Mac needs a test browser once: `npx playwright install chromium`.

One browser test checks the page without a backend. It prints a few lines with `Failed to proxy`, and it is skipped while the backend runs. Both are normal.

## Before a presentation

1. Start the backend and wait until <http://127.0.0.1:8000/health> says `ready`.
2. Run `npm.cmd run test:demo` and wait for `3 passed`.
3. Start the finished website instead of the development version. It is faster:

   ```powershell
   npm.cmd run build
   npm.cmd run start -- --port 3001
   ```

   Do not start the browser tests while this website runs. They build it again, and the running one would lose its files.

4. Open the replay once, so that the slow first answer is over.
5. For the chart in the tab **Replay trend**, press **Compare all hours** once for each example. This takes about two minutes each. The results stay until the page is reloaded, so do not reload it afterwards.
6. Street names close up come from the internet. Everything else works without it.

## If something does not work

| What you see | Why | What to do |
| --- | --- | --- |
| `npm.cmd` is not recognized | Node.js is missing, or the terminal is older than the installation | Install Node.js and open a new terminal |
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell blocks scripts | Type `npm.cmd` instead of `npm` |
| `PLEXA_API_URL is not set` | The settings file of the website is missing | Repeat the copy command of step 2 |
| `EADDRINUSE: address already in use` | The website already runs in another window | Use that one, or close it first |
| `conda` is unknown, or `Run 'conda init' before 'conda activate'` | This terminal does not know Miniforge | Windows: use Miniforge Prompt. Mac: run `~/miniforge3/bin/conda init zsh` once and open a new Terminal |
| `No module named 'plexa'` | The backend does not know where its code is | Repeat all commands of step 4, starting with `cd` |
| `error while attempting to bind on address` | The backend already runs in another window | Use that one, or close it first |
| The page says: “The PLEXA backend is not running, or it is still starting.” | Nothing answers at the address of the backend | Do step 4 and wait. The page goes on by itself |
| The page says: “The PLEXA backend is running, but data for this scenario is missing: …” | A path in `cascading-api.local.json` is wrong | Correct the line with that name and start the backend again |
| The page says: “Evaluation results are not connected yet” | The backend has no address for the results yet | Nothing, this is normal for now. The README describes the answer that the page waits for |
| `Executable doesn't exist` in a browser test | The test browser is missing | `npx playwright install chromium` |

The [README](README.md) lists every message of the page and explains which file does what.
