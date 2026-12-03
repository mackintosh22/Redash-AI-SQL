import { get } from "lodash";
import { axios } from "@/services/axios";

let statusRequest = null;

// Asks the server whether the AI assistant is set up. The answer is remembered for the page session.
export function fetchAiStatus() {
  if (!statusRequest) {
    statusRequest = axios.get("api/ai/status").catch(() => ({ enabled: false, model: null, unavailable: true }));
  }
  return statusRequest;
}

// Asks the AI for a proposed SQL query. Nothing is run: the person reviews the SQL first.
export function generateSql({ dataSourceId, question, currentSql }) {
  return axios.post("api/ai/generate_sql", {
    data_source_id: dataSourceId,
    question,
    current_sql: currentSql || "",
  });
}

export function getAiErrorMessage(error) {
  return get(error, "response.data.message") || "The AI assistant could not answer right now. Please try again.";
}
