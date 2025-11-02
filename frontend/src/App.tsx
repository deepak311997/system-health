import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { RegionOverviewPage } from './pages/RegionOverviewPage';
import { RegionDashboard } from './pages/RegionDashboard';
import { MachineHistoryPage } from "./pages/MachineHistory";
import { ThemeToggle } from "./components/ThemeToggle";
import { Footer } from "./components/Footer";
import "./index.css";

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
        <header className="bg-white dark:bg-gray-900 shadow">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <Link to="/" className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100 font-sans">
                System Health Dashboard
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="flex-grow">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Routes>
              <Route path="/" element={<RegionOverviewPage />} />
              <Route path="/region/:region" element={<RegionDashboard />} />
              <Route path="/region/:region/machine/:machineId" element={<MachineHistoryPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
        <Footer />
      </div>
    </QueryClientProvider>
  );
}

export default App;
