import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ResourceError from '../components/ui/ResourceError';
import ConfirmDeleteModal from '../components/ui/ConfirmDeleteModal';
import RoleBadge from '../components/ui/RoleBadge';
import WorkspaceNameModal from '../components/workspaces/WorkspaceNameModal';
import DashboardsPanel from '../components/dashboards/DashboardsPanel';
import MembersPanel from '../components/workspaces/MembersPanel';
import SalesDataPanel from '../components/workspaces/SalesDataPanel';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { deleteWorkspace, getWorkspace, renameWorkspace } from '../api/workspaceApi';
import { formatDate } from '../utils/format';
import { hasRole } from '../utils/permissions';

export default function WorkspacePage() {
  const { workspaceId } = useParams();
  // `key` makes React start with a clean state when you move from one workspace to another.
  return <WorkspaceView key={workspaceId} workspaceId={workspaceId} />;
}

function WorkspaceView({ workspaceId }) {
  const navigate = useNavigate();
  const { data: workspace, error, loading, reload } = useAsync(() => getWorkspace(workspaceId), [workspaceId]);
  const [dialog, setDialog] = useState(null); // 'rename' | 'delete' | null
  useDocumentTitle(workspace?.name ?? 'Workspace');

  if (loading && !workspace) {
    return (
      <p className="loading-line" role="status">
        Loading workspace…
      </p>
    );
  }

  if (error) {
    return (
      <ResourceError error={error} resource="workspace" onRetry={reload} backTo="/" backLabel="Back to workspaces" />
    );
  }

  const isOwner = hasRole(workspace.role, 'OWNER');

  async function handleRename(name) {
    await renameWorkspace(workspaceId, name);
    setDialog(null);
    reload();
  }

  async function handleDelete() {
    await deleteWorkspace(workspaceId);
    navigate('/', { replace: true });
  }

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Workspaces</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <span aria-current="page">{workspace.name}</span>
      </nav>

      <header className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">{workspace.name}</h1>
            <RoleBadge role={workspace.role} />
          </div>
          <p className="page-sub">Created {formatDate(workspace.createdAt)}</p>
        </div>
        {isOwner && (
          <div className="page-actions">
            <button type="button" className="btn btn--secondary btn--sm btn--inline" onClick={() => setDialog('rename')}>
              Rename
            </button>
            <button type="button" className="btn btn--outline-danger btn--sm btn--inline" onClick={() => setDialog('delete')}>
              Delete workspace
            </button>
          </div>
        )}
      </header>

      <div className="stack">
        <DashboardsPanel workspaceId={workspaceId} canEdit={hasRole(workspace.role, 'EDITOR')} />
        {hasRole(workspace.role, 'EDITOR') && <SalesDataPanel workspaceId={workspaceId} />}
        <MembersPanel workspaceId={workspaceId} isOwner={isOwner} />
      </div>

      <WorkspaceNameModal
        open={dialog === 'rename'}
        onClose={() => setDialog(null)}
        title="Rename workspace"
        submitLabel="Save name"
        initialName={workspace.name}
        onSubmit={handleRename}
      />
      <ConfirmDeleteModal
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title="Delete this workspace?"
        text={`“${workspace.name}” will be removed permanently, together with its members, dashboards and sales data. This can’t be undone.`}
        confirmLabel="Delete workspace"
        onConfirm={handleDelete}
      />
    </>
  );
}