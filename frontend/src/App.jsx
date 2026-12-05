import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import { ProtectedRoute, PublicOnlyRoute, UuidParams } from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import SalesImportPage from './pages/SalesImportPage';
import SignupPage from './pages/SignupPage';
import WidgetBuilderPage from './pages/WidgetBuilderPage';
import WorkspacePage from './pages/WorkspacePage';
import WorkspacesPage from './pages/WorkspacesPage';
import './styles/app.css';
import './styles/dashboards.css';
import './styles/sales.css';
import './styles/builder.css';
import './styles/toast.css';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<WorkspacesPage />} />
                <Route path="/workspaces/:workspaceId" element={<UuidParams><WorkspacePage /></UuidParams>} />
                <Route path="/workspaces/:workspaceId/dashboards/:dashboardId" element={<UuidParams><DashboardPage /></UuidParams>} />
                <Route path="/workspaces/:workspaceId/import" element={<UuidParams><SalesImportPage /></UuidParams>} />
                <Route path="/workspaces/:workspaceId/dashboards/:dashboardId/widgets/new" element={<UuidParams><WidgetBuilderPage /></UuidParams>} />
                <Route path="/workspaces/:workspaceId/dashboards/:dashboardId/widgets/:widgetId/edit" element={<UuidParams><WidgetBuilderPage /></UuidParams>} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}