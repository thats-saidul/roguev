// client/src/pages/admin/PanelHome.jsx
// /admin shows a different dashboard for each role
import { useAuth } from "../../context/AuthContext";
import Dashboard from "./Dashboard";
import StaffDashboard from "./StaffDashboard";

export default function PanelHome() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Dashboard /> : <StaffDashboard />;
}
