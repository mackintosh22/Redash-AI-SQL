"""FOR TESTING ONLY: a fake OpenAI-compatible AI service with canned answers.

It lets you try the "Ask your question" screen without installing a real model. It is NOT real
AI: it recognises a few phrases for a table called "orders" (columns order_id, customer, region,
amount, order_date). Run it with  python3 demo/fake_ai_server.py  and set in .env:
  REDASH_AI_SQL_BASE_URL=http://127.0.0.1:11500/v1
  REDASH_AI_SQL_MODEL=fake-sql
  REDASH_AI_SQL_API_KEY=test-key
"""
import json
import re
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

LOG = "/tmp/ai/requests.log"
SECRET_VALUES = ["Acme Corp", "Globex"]  # data values that must never reach the model


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path != "/v1/chat/completions":
            self.send_response(404); self.end_headers(); return
        if self.headers.get("Authorization") != "Bearer test-key":
            self.send_response(401); self.end_headers(); self.wfile.write(b"bad key"); return
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        system, user = body["messages"][0]["content"], body["messages"][1]["content"]
        question = user.split("Question:", 1)[1].strip() if "Question:" in user else ""
        q = question.lower()
        entry = {
            "model": body.get("model"),
            "question": question,
            "schema_sent": "orders(" in user and "amount" in user,
            "row_data_leaked": any(v in user or v in system for v in SECRET_VALUES),
            "dialect_in_prompt": "SQLite" in system,
        }
        with open(LOG, "a") as f:
            f.write(json.dumps(entry) + "\n")
        if "orders(" not in user:
            sql = "-- CANNOT_ANSWER: schema was missing"
        elif "delete" in q:
            sql = "DELETE FROM orders WHERE amount < 100"
        elif "weather" in q:
            sql = "-- CANNOT_ANSWER: there is no weather table"
        elif "top" in q and "order" in q:
            sql = ("SELECT order_id, customer, region, amount, order_date\nFROM orders\n"
                   "WHERE order_date >= date('now', '-10 months')\nORDER BY amount DESC\nLIMIT 10")
        elif "region" in q:
            sql = "SELECT region, ROUND(SUM(amount), 2) AS total_amount\nFROM orders\nGROUP BY region\nORDER BY total_amount DESC"
        else:
            sql = "SELECT * FROM orders LIMIT 5"
        reply = f"Sure, here is the query:\n```sql\n{sql};\n```\nLet me know if you need more."
        payload = json.dumps({"choices": [{"message": {"role": "assistant", "content": reply}}]}).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 11500), Handler).serve_forever()
