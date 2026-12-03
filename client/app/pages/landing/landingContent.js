// Copy and data for the landing page, kept separate from the layout code
// so it is easy to edit without touching any markup.

export const dataSourceNames = [
  "PostgreSQL",
  "MySQL",
  "BigQuery",
  "Snowflake",
  "MongoDB",
  "Redshift",
  "Athena",
  "ClickHouse",
  "Elasticsearch",
  "Databricks",
  "Trino",
  "Presto",
  "Oracle",
  "SQL Server",
  "Google Sheets",
  "Prometheus",
];

export const capabilities = [
  {
    key: "queries",
    icon: "code",
    title: "SQL & NoSQL Query Editor",
    text: "Write queries with schema browsing, autocompletion, parameters and saved snippets for your whole team.",
    linkText: "Open Queries",
    href: "queries",
  },
  {
    key: "visualizations",
    icon: "chart",
    title: "Rich Visualizations",
    text: "Turn any result set into charts, maps, funnels, pivot tables and counters in a few clicks.",
    linkText: "Browse Queries",
    href: "queries",
  },
  {
    key: "dashboards",
    icon: "grid",
    title: "Live Dashboards",
    text: "Combine visualizations into dashboards that refresh on a schedule and stay in sync with your data.",
    linkText: "Open Dashboards",
    href: "dashboards",
  },
  {
    key: "alerts",
    icon: "bell",
    title: "Smart Alerts",
    text: "Get notified the moment a metric crosses a threshold, by email or through your team destinations.",
    linkText: "Open Alerts",
    href: "alerts",
  },
  {
    key: "sources",
    icon: "database",
    title: "Connect Any Data Source",
    text: "Plug in warehouses, databases, APIs and files. Credentials stay on your server, under your control.",
    linkText: "Manage Data Sources",
    href: "data_sources",
  },
  {
    key: "teams",
    icon: "users",
    title: "Teams & Permissions",
    text: "Organise people into groups, decide which data sources they can reach and share insights safely.",
    linkText: "Manage Users",
    href: "users",
  },
];

export const workflowSteps = [
  {
    key: "connect",
    title: "Connect",
    text: "Add a data source and let the platform read its schema.",
  },
  {
    key: "query",
    title: "Query",
    text: "Explore your data with a fast, parameter-aware editor.",
  },
  {
    key: "visualize",
    title: "Visualize",
    text: "Pick a chart type and shape the story your data tells.",
  },
  {
    key: "share",
    title: "Share",
    text: "Publish dashboards, set alerts and keep everyone aligned.",
  },
];

export const quickLinks = [
  { key: "home", title: "Workspace Home", text: "Favorites and recent work", href: "home" },
  { key: "dashboards", title: "Dashboards", text: "Monitor live metrics", href: "dashboards" },
  { key: "queries", title: "Queries", text: "Write and run SQL", href: "queries" },
  { key: "new-query", title: "New Query", text: "Start from a blank editor", href: "queries/new" },
  { key: "alerts", title: "Alerts", text: "Stay ahead of changes", href: "alerts" },
  { key: "snippets", title: "Query Snippets", text: "Reuse trusted SQL", href: "query_snippets" },
];
