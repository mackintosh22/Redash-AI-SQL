from unittest.mock import MagicMock, patch

from redash import settings
from tests import BaseTestCase

SCHEMA = [
    {
        "name": "orders",
        "columns": [
            {"name": "id", "type": "integer"},
            {"name": "amount", "type": "real"},
        ],
    }
]


def fake_response(content):
    response = MagicMock()
    response.status_code = 200
    response.text = content
    response.json.return_value = {"choices": [{"message": {"content": content}}]}
    return response


@patch.object(settings, "AI_SQL_BASE_URL", "http://ai.test/v1")
@patch.object(settings, "AI_SQL_MODEL", "demo-model")
class TestAiSqlStatus(BaseTestCase):
    def test_reports_enabled(self, *_):
        rv = self.make_request("get", "/api/ai/status")
        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json, {"enabled": True, "model": "demo-model"})

    def test_reports_disabled_without_configuration(self, *_):
        with patch.object(settings, "AI_SQL_BASE_URL", ""):
            rv = self.make_request("get", "/api/ai/status")
        self.assertEqual(rv.json, {"enabled": False, "model": None})

    def test_requires_login(self, *_):
        rv = self.client.get(f"/{self.factory.org.slug}/api/ai/status")
        # Redash answers logged-out API calls with 404 on purpose
        self.assertEqual(rv.status_code, 404)


@patch.object(settings, "AI_SQL_BASE_URL", "http://ai.test/v1")
@patch.object(settings, "AI_SQL_MODEL", "demo-model")
@patch("redash.models.DataSource.get_schema", return_value=SCHEMA)
class TestAiSqlGenerate(BaseTestCase):
    def ask(self, data_source=None, **extra):
        data_source = data_source or self.factory.data_source
        body = {"data_source_id": data_source.id, "question": "top orders by amount"}
        body.update(extra)
        return self.make_request("post", "/api/ai/generate_sql", data=body)

    @patch("redash.ai.text_to_sql.requests.post")
    def test_returns_sql_for_review(self, post, *_):
        post.return_value = fake_response(
            "```sql\nSELECT * FROM orders ORDER BY amount DESC LIMIT 10\n```"
        )
        rv = self.ask()
        self.assertEqual(rv.status_code, 200)
        self.assertEqual(
            rv.json["sql"], "SELECT * FROM orders ORDER BY amount DESC LIMIT 10"
        )
        self.assertEqual(rv.json["model"], "demo-model")
        prompt = " ".join(m["content"] for m in post.call_args[1]["json"]["messages"])
        self.assertIn("orders(id integer, amount real)", prompt)
        self.assertIn("PostgreSQL", prompt)

    @patch("redash.ai.text_to_sql.requests.post")
    def test_never_runs_the_query(self, post, *_):
        post.return_value = fake_response("SELECT 1")
        with patch(
            "redash.models.DataSource.query_runner", new_callable=MagicMock
        ) as runner:
            runner.syntax = "sql"
            runner.name.return_value = "PostgreSQL"
            self.ask()
            runner.run_query.assert_not_called()

    @patch("redash.ai.text_to_sql.requests.post")
    def test_dangerous_sql_is_refused(self, post, *_):
        post.return_value = fake_response("DROP TABLE orders")
        rv = self.ask()
        self.assertEqual(rv.status_code, 422)
        self.assertNotIn("sql", rv.json)

    def test_disabled_without_configuration(self, *_):
        with patch.object(settings, "AI_SQL_MODEL", ""):
            rv = self.ask()
        self.assertEqual(rv.status_code, 503)

    def test_requires_a_data_source_and_a_question(self, *_):
        rv = self.make_request(
            "post", "/api/ai/generate_sql", data={"question": "hello there"}
        )
        self.assertEqual(rv.status_code, 400)
        rv = self.ask(question="")
        self.assertEqual(rv.status_code, 400)

    def test_unknown_data_source_is_not_found(self, *_):
        rv = self.make_request(
            "post",
            "/api/ai/generate_sql",
            data={"data_source_id": 99999, "question": "anything"},
        )
        self.assertEqual(rv.status_code, 404)

    def test_user_without_access_to_the_data_source_is_refused(self, *_):
        other_org_user = self.factory.create_user(
            group_ids=[self.factory.create_group().id]
        )
        rv = self.make_request(
            "post",
            "/api/ai/generate_sql",
            user=other_org_user,
            data={
                "data_source_id": self.factory.data_source.id,
                "question": "top orders",
            },
        )
        self.assertEqual(rv.status_code, 403)

    def test_non_sql_data_sources_are_refused(self, *_):
        with patch(
            "redash.models.DataSource.query_runner", new_callable=MagicMock
        ) as runner:
            runner.syntax = "json"
            rv = self.ask()
        self.assertEqual(rv.status_code, 400)

    def test_requires_login(self, *_):
        rv = self.client.post(
            f"/{self.factory.org.slug}/api/ai/generate_sql",
            json={"data_source_id": 1, "question": "x"},
        )
        # Redash answers logged-out API calls with 404 on purpose
        self.assertEqual(rv.status_code, 404)

    @patch("redash.ai.text_to_sql.requests.post")
    def test_records_an_event_without_the_question(self, post, *_):
        post.return_value = fake_response("SELECT 1")
        with patch("redash.handlers.ai.AiSqlGenerateResource.record_event") as record:
            self.ask(question="very private question about salaries")
        event = record.call_args[0][0]
        self.assertEqual(event["action"], "ai_generate_sql")
        self.assertNotIn("salaries", str(event))
