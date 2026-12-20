import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import CaregiverView from "./features/CaregiverView";
import Calendar from "./features/Calendar";
import Today from "./features/Today";
import DayDetail from "./features/DayDetail";
import FeverPlan from "./features/FeverPlan";
import PrintPlan from "./features/PrintPlan";
import Setup from "./features/Setup";
import Sources from "./features/Sources";
import Welcome from "./features/Welcome";
import { hasCycle, useCycleStore } from "./stores/cycle";

function RequireCycle() {
  const acknowledged = useCycleStore((s) => s.acknowledged);
  const cycle = useCycleStore(hasCycle);
  if (!acknowledged) return <Navigate to="/welcome" replace />;
  if (!cycle) return <Navigate to="/setup" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/fever" element={<FeverPlan />} />
        <Route path="/sources" element={<Sources />} />
        <Route path="/shared" element={<CaregiverView />} />
        <Route element={<RequireCycle />}>
          <Route path="/" element={<Today />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/day/:date" element={<DayDetail />} />
          <Route path="/print" element={<PrintPlan />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
