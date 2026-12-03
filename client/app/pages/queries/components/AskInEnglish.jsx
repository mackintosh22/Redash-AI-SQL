import React, { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import cx from "classnames";
import Alert from "antd/lib/alert";
import Button from "antd/lib/button";
import Input from "antd/lib/input";
import recordEvent from "@/services/recordEvent";
import { fetchAiStatus, generateSql, getAiErrorMessage } from "@/services/aiSql";

import "./AskInEnglish.less";

const COLLAPSED_KEY = "statusneo-ask-panel-collapsed";

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch (_error) {
    return false;
  }
}

function saveCollapsed(value) {
  try {
    window.localStorage.setItem(COLLAPSED_KEY, value ? "1" : "0");
  } catch (_error) {
    // the panel still works, it just forgets its state
  }
}

// "Ask your question in English": proposes SQL for review. It never runs anything by itself.
// People who already write SQL can ignore it or collapse it and use the editor below as before.
export default function AskInEnglish({ dataSource, currentSql, disabled, onUse }) {
  const [status, setStatus] = useState(null);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState(null);
  const [model, setModel] = useState(null);

  const dataSourceId = dataSource ? dataSource.id : null;

  useEffect(() => {
    let active = true;
    fetchAiStatus().then((result) => active && setStatus(result));
    return () => {
      active = false;
    };
  }, []);

  // a proposal belongs to the data source it was written for
  useEffect(() => {
    setDraft(null);
    setError(null);
  }, [dataSourceId]);

  const toggle = useCallback(() => {
    setCollapsed((value) => {
      saveCollapsed(!value);
      return !value;
    });
  }, []);

  const generate = useCallback(() => {
    if (!dataSourceId || !question.trim() || loading) {
      return;
    }
    setLoading(true);
    setError(null);
    recordEvent("ai_generate_sql", "query", null);
    generateSql({ dataSourceId, question: question.trim(), currentSql })
      .then((result) => {
        setDraft(result.sql);
        setModel(result.model);
      })
      .catch((requestError) => {
        setDraft(null);
        setError(getAiErrorMessage(requestError));
      })
      .finally(() => setLoading(false));
  }, [dataSourceId, question, currentSql, loading]);

  const discard = useCallback(() => {
    setDraft(null);
    setError(null);
  }, []);

  const applyDraft = useCallback(
    (run) => {
      if (draft && draft.trim()) {
        onUse(draft.trim(), run);
        setDraft(null);
      }
    },
    [draft, onUse]
  );

  const onQuestionKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        generate();
      }
    },
    [generate]
  );

  // AI only writes SQL, so other kinds of data sources (for example JSON based ones) do not get the panel
  if (!dataSource || (dataSource.syntax && dataSource.syntax !== "sql")) {
    return null;
  }

  const notConfigured = status !== null && !status.enabled;

  return (
    <div className={cx("ask-english", { collapsed })} data-test="AskInEnglishPanel">
      <header className="ask-english-header">
        <button
          type="button"
          className="ask-english-toggle"
          onClick={toggle}
          aria-expanded={!collapsed}
          data-test="AskPanelToggle"
        >
          <span className="ask-english-spark" aria-hidden="true">
            ✦
          </span>
          <span className="ask-english-title">Ask your question</span>
          <span className="ask-english-badge">AI</span>
          <span className="ask-english-hint">or write SQL in the editor below</span>
          <span className={cx("ask-english-chevron", { open: !collapsed })} aria-hidden="true" />
        </button>
      </header>

      {!collapsed && notConfigured && (
        <div className="ask-english-notice" data-test="AiNotConfigured">
          The AI assistant is not set up yet. Ask your administrator to set <code>REDASH_AI_SQL_BASE_URL</code> and{" "}
          <code>REDASH_AI_SQL_MODEL</code>. You can keep writing SQL in the editor.
        </div>
      )}

      {!collapsed && !notConfigured && (
        <div className="ask-english-body">
          <div className="ask-english-input-row">
            <Input.TextArea
              className="ask-english-input"
              autoSize={{ minRows: 1, maxRows: 4 }}
              placeholder="Ask in plain English, for example: show the top 10 orders from the last 10 months"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={onQuestionKeyDown}
              disabled={disabled || loading}
              maxLength={2000}
              data-test="AskInput"
            />
            <Button
              type="primary"
              className="ask-english-generate"
              onClick={generate}
              loading={loading}
              disabled={disabled || !question.trim()}
              data-test="GenerateSqlButton"
            >
              Generate SQL
            </Button>
          </div>

          {error && (
            <Alert
              className="ask-english-error"
              type="error"
              showIcon
              message={error}
              closable
              onClose={() => setError(null)}
              data-test="AiError"
            />
          )}

          {draft !== null && (
            <div className="ask-english-review" data-test="AiSqlReview">
              <div className="ask-english-review-head">
                <strong>Check the SQL before it runs</strong>
                <span>Written by AI{model ? ` (${model})` : ""}. You can edit it, then confirm.</span>
              </div>
              <Input.TextArea
                className="ask-english-sql"
                autoSize={{ minRows: 3, maxRows: 14 }}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                spellCheck={false}
                data-test="AiSqlText"
              />
              <div className="ask-english-actions">
                <Button
                  type="primary"
                  onClick={() => applyDraft(true)}
                  disabled={!draft.trim()}
                  data-test="ConfirmRunButton"
                >
                  Confirm &amp; run
                </Button>
                <Button onClick={() => applyDraft(false)} disabled={!draft.trim()} data-test="MoveToEditorButton">
                  Move to editor
                </Button>
                <Button type="link" onClick={discard} data-test="DiscardSqlButton">
                  Discard
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

AskInEnglish.propTypes = {
  dataSource: PropTypes.shape({ id: PropTypes.number, syntax: PropTypes.string }),
  currentSql: PropTypes.string,
  disabled: PropTypes.bool,
  onUse: PropTypes.func.isRequired,
};

AskInEnglish.defaultProps = {
  dataSource: null,
  currentSql: "",
  disabled: false,
};
