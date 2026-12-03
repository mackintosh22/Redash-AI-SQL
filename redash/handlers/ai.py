from flask import request
from flask_restful import abort

from redash import limiter, models, settings
from redash.ai import text_to_sql
from redash.handlers.base import BaseResource, get_object_or_404
from redash.permissions import require_access, require_permission, view_only


class AiSqlStatusResource(BaseResource):
    @require_permission("view_query")
    def get(self):
        return {
            "enabled": text_to_sql.is_enabled(),
            "model": settings.AI_SQL_MODEL if text_to_sql.is_enabled() else None,
        }


class AiSqlGenerateResource(BaseResource):
    @require_permission("view_query")
    @limiter.limit(settings.AI_SQL_RATE_LIMIT)
    def post(self):
        if not text_to_sql.is_enabled():
            abort(
                503,
                message="The AI assistant is not set up. Ask your administrator to configure it.",
            )

        body = request.get_json(force=True, silent=True) or {}
        data_source_id = body.get("data_source_id")
        if not data_source_id:
            abort(400, message="Choose a data source first.")

        data_source = get_object_or_404(
            models.DataSource.get_by_id_and_org, data_source_id, self.current_org
        )
        require_access(data_source, self.current_user, view_only)

        query_runner = data_source.query_runner
        if getattr(query_runner, "syntax", "sql") != "sql":
            abort(400, message="The AI assistant only works with SQL data sources.")

        try:
            schema = data_source.get_schema()
        except Exception:
            abort(502, message="Could not read the tables of this data source.")

        try:
            sql, schema_trimmed = text_to_sql.generate_sql(
                dialect=text_to_sql.dialect_name(data_source.type, query_runner.name()),
                schema=schema,
                question=body.get("question", ""),
                current_sql=body.get("current_sql", ""),
            )
        except text_to_sql.AiSqlError as error:
            abort(error.status_code, message=error.message)

        self.record_event(
            {
                "action": "ai_generate_sql",
                "object_type": "data_source",
                "object_id": data_source.id,
            }
        )

        return {
            "sql": sql,
            "model": settings.AI_SQL_MODEL,
            "schema_trimmed": schema_trimmed,
        }
