import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ResourceError from '../components/ui/ResourceError';
import ConfirmDeleteModal from '../components/ui/ConfirmDeleteModal';
import DashboardFormModal from '../components/dashboards/DashboardFormModal';
import ExportPanel from '../components/dashboards/ExportPanel';
import WidgetsSection from '../components/dashboards/WidgetsSection';
import useAsync from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getWorkspace } from '../api/workspaceApi';
import { deleteDashboard, getDashboard, updateDashboard } from '../api/dashboardApi';
import { formatDate } from '../utils/format';
import { hasRole } from '../utils/permissions';

export default function DashboardPage() {
  const { workspaceId, dashboardId } = useParams();
  // `key` starts a clean state when you move between dashboards.
  return <DashboardView key={`${workspaceId}/${dashboardId}`} workspaceId={workspaceId} dashboardId={dashboardId} />;
}

function DashboardView({ workspaceId, dashboardId }) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const workspace = useAsync(() => getWorkspace(workspaceId), [workspaceId]);
  const dashboard = useAsync(() => getDashboard(workspaceId, dashboardId), [workspaceId, dashboardId]);
  const [dialog, setDialog] = useState(null); // 'edit' | 'delete' | null
  useDocumentTitle(dashboard.data?.name ?? 'Dashboard');

  const failure = workspace.error ?? dashboard.error;
  if (failure) {
    const workspaceGone = workspace.error?.status === 404;
    return (
      <ResourceError
        error={failure}
        resource="dashboard"
        onRetry={() => {
          workspace.reload();
          dashboard.reload();
        }}
        backTo={workspaceGone ? '/' : `/workspaces/${workspaceId}`}
        backLabel={workspaceGone ? 'Back to workspaces' : 'Back to the workspace'}
      />
    );
  }

  if (!workspace.data || !dashboard.data) {
    return (
      <p className="loading-line" role="status">
        Loading dashboard…
      </p>
    );
  }

  const canEdit = hasRole(workspace.data.role, 'EDITOR');
  const current = dashboard.data;

  async function handleEdit(values) {
    await updateDashboard(workspaceId, dashboardId, values);
    setDialog(null);
    dashboard.reload();
    notify('Dashboard updated.');
  }

  async function handleDelete() {
    await deleteDashboard(workspaceId, dashboardId);
    notify('Dashboard deleted.');
    navigate(`/workspaces/${workspaceId}`, { replace: true });
  }

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Workspaces</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <Link to={`/workspaces/${workspaceId}`}>{workspace.data.name}</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <span aria-current="page">{current.name}</span>
      </nav>

      <header className="page-head">
        <div>
          <h1 className="page-title">{current.name}</h1>
          <p className="page-sub">
            {current.description ? `${current.description} ` : ''}
            <span className="page-meta">Updated {formatDate(current.updatedAt ?? current.createdAt)}.</span>
          </p>
        </div>
        {canEdit && (
          <div className="page-actions">
            <button type="button" className="btn btn--secondary btn--sm btn--inline" onClick={() => setDialog('edit')}>
              Rename
            </button>
            <button
              type="button"
              className="btn btn--outline-danger btn--sm btn--inline"
              onClick={() => setDialog('delete')}
            >
              Delete dashboard
            </button>
          </div>
        )}
      </header>

      <div className="stack">
        <WidgetsSection workspaceId={workspaceId} dashboardId={dashboardId} canEdit={canEdit} />
        <ExportPanel workspaceId={workspaceId} dashboardId={dashboardId} dashboardName={current.name} />
      </div>

      <DashboardFormModal
        open={dialog === 'edit'}
        onClose={() => setDialog(null)}
        title="Rename dashboard"
        submitLabel="Save changes"
        initialValues={{ name: current.name, description: current.description ?? '' }}
        onSubmit={handleEdit}
      />
      <ConfirmDeleteModal
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title="Delete this dashboard?"
        text={`“${current.name}” and all of its widgets will be removed permanently. This can’t be undone.`}
        confirmLabel="Delete dashboard"
        onConfirm={handleDelete}
      />
    </>
  );
}