import { reportData } from "../../scripts/report-data.js";

// The shared one-line template can inherit an earlier essay’s Git creation date.
export default () => ({
  ...reportData("projects"),
  publicationFormat: "news-analysis",
  date: "2026-12-17",
});
