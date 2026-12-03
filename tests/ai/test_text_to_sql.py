from unittest import TestCase
from unittest.mock import MagicMock, patch

import requests

from redash import settings
from redash.ai import text_to_sql
from redash.ai.text_to_sql import AiSqlError

SCHEMA = [
    {
        "name": "orders",
        "columns": [
            {"name": "id", "type": "integer"},
            {"name": "amount", "type": "real"},
        ],
    },
    {"name": "customers", "columns": ["id", "name"]},
]


def fake_response(content, status=200):
    response = MagicMock()
    response.status_code = status
    response.text = str(content)
    response.json.return_value = {"choices": [{"message": {"content": content}}]}
    return response


class TestExtractSql(TestCase):
    def test_code_fence_is_removed(self):
        self.assertEqual(
            text_to_sql.extract_sql("Here:\n```sql\nSELECT 1\n```\nDone"), "SELECT 1"
        )

    def test_plain_reply_is_kept(self):
        self.assertEqual(text_to_sql.extract_sql("SELECT 2"), "SELECT 2")

    def test_reasoning_block_is_removed(self):
        self.assertEqual(
            text_to_sql.extract_sql("<think>hmm DROP</think>```sql\nSELECT 3\n```"),
            "SELECT 3",
        )


class TestDialectName(TestCase):
    def test_known_types_get_friendly_names(self):
        self.assertEqual(text_to_sql.dialect_name("sqlite", "Sqlite"), "SQLite")
        self.assertEqual(text_to_sql.dialect_name("pg", "PostgreSQL"), "PostgreSQL")
        self.assertEqual(
            text_to_sql.dialect_name("mssql", "x"), "Microsoft SQL Server (T-SQL)"
        )

    def test_unknown_types_fall_back_to_the_runner_name_or_plain_sql(self):
        self.assertEqual(
            text_to_sql.dialect_name("brand_new", "Brand New DB"), "Brand New DB"
        )
        self.assertEqual(text_to_sql.dialect_name("brand_new", ""), "SQL")


class TestSchemaText(TestCase):
    def test_tables_and_columns_are_listed(self):
        text, trimmed = text_to_sql.build_schema_text(SCHEMA, "orders")
        self.assertIn("orders(id integer, amount real)", text)
        self.assertIn("customers(id, name)", text)
        self.assertFalse(trimmed)

    def test_large_schema_keeps_tables_that_match_the_question(self):
        schema = [{"name": f"table_{i}", "columns": ["a", "b"]} for i in range(200)]
        schema.append({"name": "invoices", "columns": ["total", "paid_at"]})
        text, trimmed = text_to_sql.build_schema_text(
            schema, "total of invoices", max_chars=300
        )
        self.assertIn("invoices(total, paid_at)", text)
        self.assertTrue(trimmed)
        self.assertLessEqual(len(text), 300)

    def test_prompt_contains_schema_question_and_date_but_no_data(self):
        messages = text_to_sql.build_messages(
            "SQLite", "orders(id, amount)", "top orders", "SELECT 1"
        )
        joined = " ".join(m["content"] for m in messages)
        self.assertIn("orders(id, amount)", joined)
        self.assertIn("top orders", joined)
        self.assertIn("SQLite", joined)
        self.assertIn("SELECT 1", joined)


@patch.object(settings, "AI_SQL_BASE_URL", "http://ai.test/v1")
@patch.object(settings, "AI_SQL_MODEL", "demo-model")
@patch.object(settings, "AI_SQL_API_KEY", "secret-key")
class TestGenerateSql(TestCase):
    def test_enabled_needs_url_and_model(self, *_):
        self.assertTrue(text_to_sql.is_enabled())
        with patch.object(settings, "AI_SQL_MODEL", ""):
            self.assertFalse(text_to_sql.is_enabled())
        with patch.object(settings, "AI_SQL_BASE_URL", ""):
            self.assertFalse(text_to_sql.is_enabled())

    @patch("redash.ai.text_to_sql.requests.post")
    def test_returns_clean_sql_and_calls_the_model_correctly(self, post, *_):
        post.return_value = fake_response("```sql\nSELECT id FROM orders;\n```")
        sql, trimmed = text_to_sql.generate_sql("SQLite", SCHEMA, "list order ids")
        self.assertEqual(sql, "SELECT id FROM orders")
        self.assertFalse(trimmed)
        url = post.call_args[0][0]
        self.assertEqual(url, "http://ai.test/v1/chat/completions")
        self.assertEqual(
            post.call_args[1]["headers"]["Authorization"], "Bearer secret-key"
        )
        self.assertEqual(post.call_args[1]["json"]["model"], "demo-model")
        self.assertEqual(post.call_args[1]["json"]["temperature"], 0)

    @patch("redash.ai.text_to_sql.requests.post")
    def test_dangerous_sql_is_blocked(self, post, *_):
        post.return_value = fake_response("```sql\nDELETE FROM orders\n```")
        with self.assertRaises(AiSqlError) as context:
            text_to_sql.generate_sql("SQLite", SCHEMA, "remove all orders")
        self.assertEqual(context.exception.status_code, 422)

    @patch("redash.ai.text_to_sql.requests.post")
    def test_cannot_answer_is_reported(self, post, *_):
        post.return_value = fake_response("-- CANNOT_ANSWER: there is no weather table")
        with self.assertRaises(AiSqlError) as context:
            text_to_sql.generate_sql("SQLite", SCHEMA, "what is the weather")
        self.assertIn("weather table", context.exception.message)

    @patch("redash.ai.text_to_sql.requests.post")
    def test_service_errors_become_readable_messages(self, post, *_):
        post.side_effect = requests.exceptions.ConnectionError("boom")
        with self.assertRaises(AiSqlError) as context:
            text_to_sql.generate_sql("SQLite", SCHEMA, "list orders")
        self.assertEqual(context.exception.status_code, 502)
        self.assertNotIn("secret-key", context.exception.message)

        post.side_effect = requests.exceptions.Timeout()
        with self.assertRaises(AiSqlError) as context:
            text_to_sql.generate_sql("SQLite", SCHEMA, "list orders")
        self.assertEqual(context.exception.status_code, 504)

        post.side_effect = None
        post.return_value = fake_response("x", status=500)
        with self.assertRaises(AiSqlError):
            text_to_sql.generate_sql("SQLite", SCHEMA, "list orders")

        post.return_value = MagicMock(
            status_code=200, json=MagicMock(return_value={"unexpected": True})
        )
        with self.assertRaises(AiSqlError):
            text_to_sql.generate_sql("SQLite", SCHEMA, "list orders")

    def test_bad_input_is_rejected_before_calling_the_model(self, *_):
        with patch("redash.ai.text_to_sql.requests.post") as post:
            for question in ("", "  ", "ab", "x" * 2001):
                with self.assertRaises(AiSqlError):
                    text_to_sql.generate_sql("SQLite", SCHEMA, question)
            with self.assertRaises(AiSqlError):
                text_to_sql.generate_sql("SQLite", [], "list orders please")
            post.assert_not_called()
