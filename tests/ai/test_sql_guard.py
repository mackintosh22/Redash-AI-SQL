from unittest import TestCase

from redash.ai.sql_guard import UnsafeSqlError, validate_read_only_sql


class TestSqlGuardAllowed(TestCase):
    def test_plain_select_is_accepted(self):
        self.assertEqual(
            validate_read_only_sql("SELECT * FROM orders"), "SELECT * FROM orders"
        )

    def test_trailing_semicolon_is_removed(self):
        self.assertEqual(validate_read_only_sql("SELECT 1;"), "SELECT 1")
        self.assertEqual(validate_read_only_sql("SELECT 1 ; \n"), "SELECT 1")

    def test_with_query_is_accepted(self):
        sql = "WITH t AS (SELECT 1 AS a) SELECT a FROM t"
        self.assertEqual(validate_read_only_sql(sql), sql)

    def test_keywords_inside_text_and_quoted_names_are_ignored(self):
        sql = "SELECT 'DROP TABLE x; DELETE' AS note, \"update\" FROM \"into\" WHERE name = 'it''s; insert'"
        self.assertEqual(validate_read_only_sql(sql), sql)

    def test_keywords_inside_comments_are_ignored(self):
        sql = "SELECT 1 -- delete everything;\n/* drop table x; */"
        self.assertEqual(validate_read_only_sql(sql), sql)

    def test_function_names_that_look_like_keywords_are_accepted(self):
        sql = "SELECT replace(name, 'a', 'b'), created_at, updated_at FROM t"
        self.assertEqual(validate_read_only_sql(sql), sql)

    def test_parenthesised_select_is_accepted(self):
        self.assertEqual(
            validate_read_only_sql("(SELECT 1) UNION (SELECT 2)"),
            "(SELECT 1) UNION (SELECT 2)",
        )


class TestSqlGuardBlocked(TestCase):
    def assert_blocked(self, sql):
        with self.assertRaises(UnsafeSqlError, msg=sql):
            validate_read_only_sql(sql)

    def test_changing_statements_are_blocked(self):
        for sql in (
            "DELETE FROM orders",
            "UPDATE orders SET amount = 0",
            "INSERT INTO orders VALUES (1)",
            "DROP TABLE orders",
            "ALTER TABLE orders ADD COLUMN x int",
            "CREATE TABLE x (a int)",
            "TRUNCATE orders",
            "GRANT ALL ON orders TO bob",
            "MERGE INTO a USING b ON 1=1 WHEN MATCHED THEN DELETE",
            "CALL do_something()",
            "COPY orders TO '/tmp/x.csv'",
            "ATTACH 'x.db' AS other",
            "PRAGMA writable_schema = 1",
        ):
            self.assert_blocked(sql)

    def test_multiple_statements_are_blocked(self):
        self.assert_blocked("SELECT 1; SELECT 2")
        self.assert_blocked("SELECT 1; DROP TABLE orders")

    def test_hidden_writes_inside_a_select_are_blocked(self):
        self.assert_blocked("SELECT * INTO new_table FROM orders")
        self.assert_blocked(
            "WITH x AS (DELETE FROM orders RETURNING *) SELECT * FROM x"
        )
        self.assert_blocked("SELECT 1 /* ok */ ; /* x */ DROP TABLE orders")

    def test_keywords_in_any_case_are_blocked(self):
        self.assert_blocked("select 1; dRoP table orders")
        self.assert_blocked(
            "SELECT * FROM orders WHERE id IN (SELECT id FROM x) \n INTO OUTFILE '/tmp/x'"
        )

    def test_empty_and_oversized_input_is_blocked(self):
        self.assert_blocked("")
        self.assert_blocked("   ")
        self.assert_blocked(None)
        self.assert_blocked("SELECT " + "a, " * 5000 + "b")

    def test_text_that_is_not_sql_is_blocked(self):
        self.assert_blocked("Sure! Here is your query")
        self.assert_blocked("EXPLAIN SELECT 1")
