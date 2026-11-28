
import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";

import Dashboard from "./pages/Dashboard";
import SubmitBug from "./pages/SubmitBug";
import BugHistory from "./pages/BugHistory";
import BugDetails from "./pages/BugDetails";
import HumanReview from "./pages/HumanReview";
import AnalysisResults from "./pages/AnalysisResults";
import AIInsights from "./pages/AIInsights";
import Settings from "./pages/Settings";
import HelpSupport from "./pages/HelpSupport";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

function App() {
  useEffect(() => {
    // Keep BugWise permanently in Dark Mode.
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";

    // Remove the old saved theme preference.
    localStorage.removeItem("bugwise_theme");
  }, []);

  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />

          <Route
            path="/submit-bug"
            element={<SubmitBug />}
          />

          <Route
            path="/bugs"
            element={<BugHistory />}
          />

          <Route
            path="/bugs/:bugReportId"
            element={<BugDetails />}
          />

          <Route
            path="/review"
            element={<HumanReview />}
          />

          <Route
            path="/analysis/:bugReportId"
            element={<AnalysisResults />}
          />

          <Route
            path="/ai-insights"
            element={<AIInsights />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />

          <Route
            path="/help"
            element={<HelpSupport />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="*"
            element={<NotFound />}
          />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;
