import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Showcase from "./pages/Showcase";
import Dashboard from "./pages/Dashboard";
import Results from "./pages/Results";

function App() {
  return (
    <Router>
      <div className="min-h-screen font-sans selection:bg-indigo-500 selection:text-white">
        <Routes>
          {/* Main Portfolio / Showcase on trialrun.io */}
          <Route path="/" element={<Showcase />} />
          {/* Holiday Planner App */}
          <Route path="/planner" element={<Dashboard />} />
          <Route path="/results" element={<Results />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
