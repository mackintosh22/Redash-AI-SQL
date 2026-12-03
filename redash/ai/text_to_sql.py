"""Turns an English question into a proposed SQL query using an OpenAI-compatible model."""

import logging
import re
from datetime import date

import requests

from redash import settings
from redash.ai.sql_guard import UnsafeSqlError, validate_read_only_sql

logger = logging.getLogger(__name__)

MIN_QUESTION_LENGTH = 3
MAX_QUESTION_LENGTH = 2000
MAX_CURRENT_SQL_LENGTH = 4000
DEFAULT_ROW_LIMIT = 1000

SYSTEM_PROMPT = """You are an expert {dialect} data analyst.
Convert the user's question into ONE read-only SQL query for the database schema provided.

Rules:
- Reply with only the SQL query inside a single ```sql code block, and nothing else.
- Use only the tables and columns listed in the schema. Never invent names.
- Write only a SELECT query (a WITH ... SELECT is fine). Never change data or structure.
- Add a LIMIT of {row_limit} unless the question asks for a specific number of rows.
- Today's date is {today}. Use {dialect} date functions for relative dates such as "last 10 months".
- If the question cannot be answered from this schema, reply with exactly: -- CANNOT_ANSWER: <short reason>
"""


# Friendly SQL dialect names, so the model uses the right date functions and syntax.
DIALECT_NAMES = {
    "pg": "PostgreSQL",
    "cockroach": "PostgreSQL",
    "redshift": "Amazon Redshift (PostgreSQL based)",
    "redshift_iam": "Amazon Redshift (PostgreSQL based)",
    "mysql": "MySQL",
    "mysql_ro": "MySQL",
    "sqlite": "SQLite",
    "mssql": "Microsoft SQL Server (T-SQL)",
    "mssql_odbc": "Microsoft SQL Server (T-SQL)",
    "oracle": "Oracle SQL",
    "bigquery": "Google BigQuery Standard SQL",
    "snowflake": "Snowflake",
    "athena": "Amazon Athena (Trino SQL)",
    "presto": "Presto",
    "trino": "Trino",
    "clickhouse": "ClickHouse",
    "duckdb": "DuckDB",
    "databricks": "Databricks SQL",
    "vertica": "Vertica",
}


def dialect_name(type_name: str, fallback: str = "") -> str:
    return DIALECT_NAMES.get(type_name) or fallback or "SQL"


class AiSqlError(Exception):
    """A problem the person should be told about (not a bug)."""

    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def is_enabled() -> bool:
    return bool(settings.AI_SQL_BASE_URL and settings.AI_SQL_MODEL)


def _column_text(column) -> str:
    if isinstance(column, dict):
        name = column.get("name", "")
        column_type = column.get("type")
        return f"{name} {column_type}" if column_type else str(name)
    return str(column)


def _table_line(table) -> str:
    columns = ", ".join(_column_text(column) for column in table.get("columns", []))
    return f"{table.get('name', '')}({columns})"


def _question_words(question: str) -> set:
    return {
        word for word in re.findall(r"[a-z0-9_]+", question.lower()) if len(word) > 2
    }


def _relevance(table, words: set) -> int:
    haystack = " ".join(
        [str(table.get("name", ""))]
        + [_column_text(c) for c in table.get("columns", [])]
    ).lower()
    return sum(1 for word in words if word in haystack)


def build_schema_text(schema, question: str, max_chars: int = None):
    """List the tables for the prompt. Large schemas keep the tables closest to the question."""
    max_chars = max_chars or settings.AI_SQL_MAX_SCHEMA_CHARS
    tables = list(schema or [])
    words = _question_words(question)
    ranked = sorted(
        tables,
        key=lambda table: (-_relevance(table, words), str(table.get("name", ""))),
    )

    lines = []
    used = 0
    for table in ranked:
        line = _table_line(table)
        if used + len(line) + 1 > max_chars:
            continue
        lines.append(line)
        used += len(line) + 1

    return "\n".join(lines), len(lines) < len(tables)


def build_messages(
    dialect: str, schema_text: str, question: str, current_sql: str = ""
):
    system = SYSTEM_PROMPT.format(
        dialect=dialect, row_limit=DEFAULT_ROW_LIMIT, today=date.today().isoformat()
    )
    user = f"Database schema:\n{schema_text}\n\n"
    if current_sql and current_sql.strip():
        user += f"The user's current query (change it if the question asks for that):\n{current_sql.strip()[:MAX_CURRENT_SQL_LENGTH]}\n\n"
    user += f"Question: {question}"
    return [{"role": "system", "content": system}, {"role": "user", "content": user}]


def extract_sql(text: str) -> str:
    """Take the SQL out of the model's reply, ignoring reasoning blocks and code fences."""
    text = re.sub(
        r"<think>.*?</think>", "", text or "", flags=re.DOTALL | re.IGNORECASE
    ).strip()

    fenced = re.search(r"```(?:sql|SQL)?\s*(.*?)```", text, flags=re.DOTALL)
    if fenced:
        return fenced.group(1).strip()

    return text


def call_model(messages) -> str:
    url = settings.AI_SQL_BASE_URL.rstrip("/") + "/chat/completions"
    headers = {"Content-Type": "application/json"}
    if settings.AI_SQL_API_KEY:
        headers["Authorization"] = f"Bearer {settings.AI_SQL_API_KEY}"

    payload = {
        "model": settings.AI_SQL_MODEL,
        "messages": messages,
        "temperature": 0,
        "max_tokens": 800,
    }

    try:
        response = requests.post(
            url, json=payload, headers=headers, timeout=settings.AI_SQL_TIMEOUT_SECONDS
        )
    except requests.exceptions.Timeout:
        raise AiSqlError(
            "The AI service took too long to answer. Try again or use a smaller model.",
            504,
        )
    except requests.exceptions.RequestException:
        logger.exception("Could not reach the AI service")
        raise AiSqlError(
            "Could not reach the AI service. Ask your administrator to check its address.",
            502,
        )

    if response.status_code != 200:
        logger.warning(
            "AI service returned %s: %s", response.status_code, response.text[:300]
        )
        raise AiSqlError(
            f"The AI service returned an error (HTTP {response.status_code}).", 502
        )

    try:
        return response.json()["choices"][0]["message"]["content"]
    except (ValueError, KeyError, IndexError, TypeError):
        raise AiSqlError(
            "The AI service sent a reply that could not be understood.", 502
        )


def generate_sql(dialect: str, schema, question: str, current_sql: str = ""):
    """Return (sql, schema_was_trimmed). Raises AiSqlError for problems worth showing to the person."""
    question = (question or "").strip()
    if len(question) < MIN_QUESTION_LENGTH:
        raise AiSqlError("Please write your question in a few words.")
    if len(question) > MAX_QUESTION_LENGTH:
        raise AiSqlError("The question is too long. Please shorten it.")
    if not schema:
        raise AiSqlError(
            "This data source has no tables to ask about yet. Refresh its schema and try again."
        )

    schema_text, trimmed = build_schema_text(schema, question)
    reply = call_model(build_messages(dialect, schema_text, question, current_sql))
    sql = extract_sql(reply)

    if "CANNOT_ANSWER" in sql.upper():
        reason = (
            sql.split(":", 1)[1].strip()
            if ":" in sql
            else "the tables do not contain this information."
        )
        raise AiSqlError(
            f"This question cannot be answered from the available tables: {reason}", 422
        )

    try:
        return validate_read_only_sql(sql), trimmed
    except UnsafeSqlError as error:
        raise AiSqlError(
            f"The AI suggested a query that was blocked for safety. {error}", 422
        )
