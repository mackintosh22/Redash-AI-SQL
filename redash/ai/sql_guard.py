"""Safety check for SQL written by the AI assistant.

The assistant never runs anything: it only proposes a query for a person to review.
This guard is an extra safety net that rejects anything that is not a single,
read-only SELECT. It is not a replacement for a read-only database user.
"""

import re

MAX_SQL_LENGTH = 8000

# Words that start or hide a statement that changes data, structure or settings.
FORBIDDEN_KEYWORDS = (
    "INSERT",
    "UPDATE",
    "DELETE",
    "DROP",
    "ALTER",
    "CREATE",
    "TRUNCATE",
    "GRANT",
    "REVOKE",
    "MERGE",
    "CALL",
    "EXEC",
    "EXECUTE",
    "COPY",
    "ATTACH",
    "DETACH",
    "PRAGMA",
    "VACUUM",
    "INTO",
    "LOAD",
    "INSTALL",
)

_FORBIDDEN_PATTERN = re.compile(
    r"\b(" + "|".join(FORBIDDEN_KEYWORDS) + r")\b", re.IGNORECASE
)


class UnsafeSqlError(ValueError):
    """Raised when the generated SQL is not a single read-only query."""


def _strip_comments_and_literals(sql: str) -> str:
    """Return the SQL with comments and quoted text blanked out, so only real keywords remain."""
    result = []
    index = 0
    length = len(sql)

    while index < length:
        char = sql[index]
        pair = sql[index : index + 2]

        if pair == "--":
            end = sql.find("\n", index)
            index = length if end == -1 else end
            result.append(" ")
        elif pair == "/*":
            end = sql.find("*/", index + 2)
            index = length if end == -1 else end + 2
            result.append(" ")
        elif char in ("'", '"', "`"):
            quote = char
            index += 1
            while index < length:
                if sql[index] == quote:
                    # a doubled quote is an escaped quote inside the text
                    if sql[index + 1 : index + 2] == quote:
                        index += 2
                        continue
                    break
                index += 1
            index += 1
            result.append(" ")
        else:
            result.append(char)
            index += 1

    return "".join(result)


def validate_read_only_sql(sql: str) -> str:
    """Return the SQL without a trailing semicolon, or raise UnsafeSqlError."""
    cleaned = (sql or "").strip()

    if not cleaned:
        raise UnsafeSqlError("The AI returned an empty query.")
    if len(cleaned) > MAX_SQL_LENGTH:
        raise UnsafeSqlError("The generated query is too long to review safely.")

    cleaned = cleaned.rstrip(";").rstrip()
    scannable = _strip_comments_and_literals(cleaned)

    if ";" in scannable:
        raise UnsafeSqlError("Only a single SQL statement is allowed.")

    words = scannable.split()
    first_word = words[0].lstrip("(").upper() if words else ""
    if first_word not in ("SELECT", "WITH"):
        raise UnsafeSqlError("Only SELECT queries are allowed.")

    forbidden = _FORBIDDEN_PATTERN.search(scannable)
    if forbidden:
        raise UnsafeSqlError(
            f"The query uses a word that is not allowed here: {forbidden.group(1).upper()}."
        )

    return cleaned
