# StatusNeo Data Studio

A black-and-yellow, futuristic data workspace for writing queries, building
visualizations, assembling dashboards and setting alerts. It is built on the
open-source Redash engine (BSD-2 licensed, see `LICENSE`) with a fully
re-themed interface.

## What is different

- A public **landing page** at `/` introduces the product; **Launch Platform**
  opens the workspace (you sign in first if needed).
- One **StatusNeo theme** across every screen: workspace, dashboards, query
  editor, charts, dialogs, login, setup and password pages.
- A **light / dark switch** (sun and moon button) on the landing page, the
  sidebar and the sign-in pages. The choice is remembered in the browser.
- The logo, loader, empty-state art and avatars are drawn in code (SVG / CSS),
  not loaded from image files.
- Help buttons open an **in-app help panel**. Nothing in the interface sends you
  to another website.
- Charts are drawn with **Apache ECharts** (canvas) instead of Plotly: line, bar,
  area, scatter, bubble, box, pie and heatmap charts, with animation, zoom,
  save-as-image and automatic light / dark colours.
- Nothing is sent to third parties: version checks, usage beacons and Gravatar
  images are removed.

## Quick start

```bash
./run.sh          # macOS / Linux / Git Bash: Docker when available, otherwise local
.\run.ps1         # Windows PowerShell: Docker
```

Then open <http://localhost:5050> (Docker, port set in `.env`) or
<http://localhost:5000> (local), press **Launch Platform** and create your admin account.

| Command | What it does |
| --- | --- |
| `./run.sh docker` | Builds and starts everything with Docker Compose |
| `./run.sh local` | Runs without Docker (needs Python 3.13 or `uv`, PostgreSQL and Redis; no Node) |
| `./run.sh stop` | Stops the services (data is kept) |

The first run creates a `.env` file with new random secrets. Set `PORT` in
`.env` to change the port (it must be free on your machine).

## Ask your question in English (AI assistant)

On the query page, above the SQL editor, there is an **Ask your question** box.
Type a question such as "show the top 10 orders from the last 10 months" and press
**Generate SQL**. The proposed SQL appears for review. You can edit it, then:

- **Confirm & run** puts it in the editor and runs it like any other query,
- **Move to editor** puts it in the editor without running it,
- **Discard** throws it away.

People who already write SQL can ignore the box (or collapse it) and use the editor as before.
The AI never runs anything by itself, never sees your rows (only table and column names),
only proposes a single read-only SELECT, and every query still runs with the user's normal permissions.

It needs an AI model that speaks the OpenAI-compatible API. Choose one in `.env`:

| Option | Settings |
| --- | --- |
| Local and private (Docker) | run `.\run.ps1 -Ai` or `./run.sh ai`, which starts Ollama and downloads `qwen2.5-coder:1.5b` (about 1 GB) |
| Bigger local model | set `AI_MODEL=qwen2.5-coder:7b` before running the command (needs about 5 GB more memory) |
| Hosted API | `REDASH_AI_SQL_BASE_URL`, `REDASH_AI_SQL_MODEL` and `REDASH_AI_SQL_API_KEY` |

AI-written SQL can be wrong, especially with small models, which is why you always review it first.
The feature only appears for SQL data sources, and is off (with a short notice) until a model is configured.

## Light on resources

A **DuckDB** data source is built in (Settings, Data Sources, New Data Source, DuckDB).
It opens a `.duckdb` file or an in-memory database. For security the connector
blocks local file access, so Parquet files on disk are not readable by default.
Remote Parquet over `https://` needs the `httpfs` extension (enter `httpfs` in the
Extensions field). The Docker image and `./run.sh local` both include the driver.

## Light on resources

- The web interface is **already compiled** in `client/dist` (about 13 MB), so
  neither Docker nor your laptop has to run the memory hungry webpack build.
  Node.js is not needed to run the project.
- Every container has a memory cap (server 640 MB, worker 640 MB, scheduler
  320 MB, Postgres 384 MB, Redis 256 MB), roughly 2.2 GB in total at most.
- Charts run in the browser, so the server load does not grow with chart count.
  For large data, aggregate in SQL and add `LIMIT`; results are cached in Redis.

### Rebuilding the web interface

Only needed after you change code under `client/` or `viz-lib/`:

```bash
pnpm install
pnpm run build                         # needs about 2.5 GB of free memory
docker compose build                   # picks up the new client/dist
# or compile inside Docker instead:
docker compose build --build-arg FRONTEND=source
```

## Project layout

- `client/app/assets/less/statusneo/` - theme tokens and style overrides
- `client/app/pages/landing/` - landing page
- `client/app/components/brand/` - logo and theme switch
- `client/app/components/HelpTrigger.jsx`, `helpContent.js` - in-app help
- `viz-lib/src/visualizations/chart/echarts/` - ECharts option builders (cartesian, pie, heatmap)
- `redash/` - Flask backend, `viz-lib/` - chart library

## Development

```bash
pnpm install
pnpm run build      # production build (needs ~2.5 GB of free memory)
pnpm run jest       # unit tests
```

The production build skips source maps; set `SOURCE_MAPS=true` to keep them.
