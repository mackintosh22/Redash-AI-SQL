// In-app help articles. They are shown inside the help panel, so no help
// button ever sends the user away from the application.

export const HELP_ARTICLES = {
  HOME: {
    title: "Help",
    sections: [
      {
        heading: "Welcome to StatusNeo Data Studio",
        text: "Connect a data source, write a query, turn the result into a visualization and publish it on a dashboard.",
      },
      {
        heading: "Where to start",
        list: [
          "Data sources: Settings → Data Sources lets you connect your databases and APIs.",
          "Queries: use Create → New Query to explore your data with SQL or the native language of the source.",
          "Dashboards: group visualizations together and share them with your team.",
          "Alerts: get notified when a query result crosses a threshold.",
        ],
      },
      {
        heading: "Tips",
        list: [
          "Press Ctrl/Cmd + Enter in the query editor to run the query.",
          "Use the theme switch in the navigation bar to change between dark and light mode.",
          "Favorite queries and dashboards to find them faster on the home page.",
        ],
      },
    ],
  },
  GETTING_STARTED: {
    title: "Guide: Getting Started",
    sections: [
      {
        heading: "Set up in three steps",
        list: [
          "Connect a data source from Settings → Data Sources.",
          "Create a query and run it to see your data.",
          "Add a visualization, then place it on a new dashboard.",
        ],
      },
    ],
  },
  DASHBOARDS: {
    title: "Guide: Dashboards",
    sections: [
      {
        heading: "Working with dashboards",
        text: "Dashboards combine visualizations and text widgets. Use Edit to add widgets, drag to arrange them and resize from the corners.",
      },
      {
        heading: "Keep them fresh",
        text: "Choose a refresh rate from the refresh menu so the dashboard reloads its queries automatically.",
      },
    ],
  },
  QUERIES: {
    title: "Guide: Queries",
    sections: [
      {
        heading: "Writing queries",
        text: "Select a data source, browse its schema on the left and type your query. Save it to reuse it in visualizations and dashboards.",
      },
      {
        heading: "Parameters",
        text: "Wrap a name in double curly braces, for example {{ region }}, to turn it into a parameter you can change without editing the query.",
      },
    ],
  },
  ALERTS: {
    title: "Guide: Alerts",
    sections: [
      {
        heading: "Monitor a value",
        text: "Alerts watch a column in a saved query. Choose a condition and a threshold, and pick who should be notified when it triggers.",
      },
    ],
  },
  ALERT_SETUP: {
    title: "Guide: Setting Up a New Alert",
    sections: [
      {
        heading: "Create an alert",
        list: [
          "Pick a saved query that returns the value to watch.",
          "Choose the value column, the operator and the threshold.",
          "Set how often the alert may notify you, then add destinations.",
        ],
      },
    ],
  },
  ALERT_NOTIF_TEMPLATE_GUIDE: {
    title: "Guide: Custom Alert Notifications",
    sections: [
      {
        heading: "Custom templates",
        text: "Use a custom subject and body to control what a notification says. Available variables include ALERT_NAME, ALERT_URL, ALERT_STATUS, ALERT_CONDITION, ALERT_THRESHOLD, QUERY_NAME, QUERY_URL and QUERY_RESULT_VALUE.",
      },
    ],
  },
  FAVORITES: {
    title: "Guide: Favorites",
    sections: [
      {
        heading: "Favorites",
        text: "Click the star next to a query or dashboard to favorite it. Favorites appear on the home page and in their own list.",
      },
    ],
  },
  MANAGE_PERMISSIONS: {
    title: "Guide: Managing Query Permissions",
    sections: [
      {
        heading: "Who can edit a query",
        text: "The owner can grant edit access to other users. Use the Manage Permissions option in the query menu to add or remove editors.",
      },
    ],
  },
  SHARE_DASHBOARD: {
    title: "Guide: Sharing and Embedding Dashboards",
    sections: [
      {
        heading: "Sharing",
        text: "Use the Share button on a dashboard to create a public link. Anyone with the link can view it without signing in, so only share data you are comfortable making visible.",
      },
    ],
  },
  VALUE_SOURCE_OPTIONS: {
    title: "Guide: Value Source Options",
    sections: [
      {
        heading: "Parameter values",
        text: "A query parameter can offer a fixed list of values you type in, or a list taken from another query. The first column of that query is used as the value, and an optional second column as the label.",
      },
    ],
  },
  NUMBER_FORMAT_SPECS: {
    title: "Formatting Numbers",
    sections: [
      {
        heading: "Number format patterns",
        text: "Patterns use # and 0 for digits, a comma for thousands and a dot for decimals. For example 0,0.00 shows 1,234.50.",
      },
    ],
  },
  AUTHENTICATION_OPTIONS: {
    title: "Guide: Authentication Options",
    sections: [
      {
        heading: "Sign-in methods",
        text: "Password login is enabled by default. Administrators can also enable single sign-on methods such as Google, SAML or OpenID Connect in the server configuration.",
      },
    ],
  },
  USAGE_DATA_SHARING: {
    title: "Help: Usage Data",
    sections: [
      {
        heading: "Usage data",
        text: "This workspace does not send usage data anywhere.",
      },
    ],
  },
  MAIL_CONFIG: {
    title: "Guide: Mail Configuration",
    sections: [
      {
        heading: "Email settings",
        text: "Alert and invitation emails need an SMTP server. Set the REDASH_MAIL_SERVER, REDASH_MAIL_PORT, REDASH_MAIL_USERNAME and REDASH_MAIL_PASSWORD environment variables and restart the server.",
      },
    ],
  },
  DATE_FORMAT_SPECS: {
    title: "Formatting Dates and Times",
    sections: [
      {
        heading: "Date and time patterns",
        list: [
          "YYYY - four digit year, MM - month number, DD - day of month.",
          "HH - hours (24h), hh - hours (12h), mm - minutes, ss - seconds, A - AM / PM.",
          "Example: YYYY-MM-DD HH:mm shows 2026-11-02 14:30.",
        ],
      },
    ],
  },
  TICK_FORMAT_SPECS: {
    title: "Tick Formatting",
    sections: [
      {
        heading: "Axis tick labels",
        text: "Use d3 style patterns to format axis labels, for example .2f for two decimals, , for thousands separators and .0% for percentages.",
      },
    ],
  },
  DS_ATHENA: {
    title: "Guide: Setting up Amazon Athena",
    sections: [
      {
        heading: "Amazon Athena",
        text: "Provide your AWS region, an S3 staging path for query results and credentials with permission to run Athena queries and read the Glue catalog.",
      },
    ],
  },
  DS_BIGQUERY: {
    title: "Guide: Setting up BigQuery",
    sections: [
      {
        heading: "BigQuery",
        text: "Create a service account with BigQuery access, download its JSON key and upload it in the data source form together with your project ID.",
      },
    ],
  },
  DS_URL: {
    title: "Guide: Setting up URL",
    sections: [
      {
        heading: "URL data source",
        text: "Query any URL that returns JSON, CSV or another supported format. Optionally set a base URL so queries only need the path.",
      },
    ],
  },
  DS_MONGODB: {
    title: "Guide: Setting up MongoDB",
    sections: [
      {
        heading: "MongoDB",
        text: "Enter the connection string and database name. Queries are written as JSON documents that name the collection and the operation to run.",
      },
    ],
  },
  DS_GOOGLE_SPREADSHEETS: {
    title: "Guide: Setting up Google Spreadsheets",
    sections: [
      {
        heading: "Google Spreadsheets",
        text: "Create a service account, upload its JSON key and share each spreadsheet with the service account email address.",
      },
    ],
  },
  DS_AXIBASETSD: {
    title: "Guide: Setting up Axibase Time Series",
    sections: [
      {
        heading: "Axibase Time Series Database",
        text: "Provide the server protocol, host, port and credentials of your Axibase instance.",
      },
    ],
  },
  DS_RESULTS: {
    title: "Guide: Setting up Query Results",
    sections: [
      {
        heading: "Query Results",
        text: "Query the cached results of saved queries with SQL by referring to them as query_<id>, for example SELECT * FROM query_42.",
      },
    ],
  },
};

export function getHelpArticle(type) {
  return HELP_ARTICLES[type] || HELP_ARTICLES.HOME;
}
