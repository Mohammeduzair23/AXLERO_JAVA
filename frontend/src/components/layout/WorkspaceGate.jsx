import { Link } from 'react-router-dom';
import ResourceError from '../ui/ResourceError';
import StateMessage from '../ui/StateMessage';
import useAsync from '../../hooks/useAsync';
import { getWorkspace } from '../../api/workspaceApi';
import { hasRole } from '../../utils/permissions';

/**
 * Loads a workspace, then renders `children(workspace)` only if it loaded and the person has at least `minRole`.
 * Handles the loading, error and "not allowed" states so each page does not have to.
 */
export default function WorkspaceGate({ workspaceId, minRole, forbiddenTitle, forbiddenText, children }) {
  const { data: workspace, error, reload } = useAsync(() => getWorkspace(workspaceId), [workspaceId]);

  if (error) {
    return (
      <ResourceError error={error} resource="workspace" onRetry={reload} backTo="/" backLabel="Back to workspaces" />
    );
  }
  if (!workspace) {
    return (
      <p className="loading-line" role="status">
        Loading…
      </p>
    );
  }
  if (minRole && !hasRole(workspace.role, minRole)) {
    return (
      <StateMessage tone="error" title={forbiddenTitle} text={forbiddenText}>
        <Link to={`/workspaces/${workspaceId}`} className="btn btn--secondary btn--inline">
          Back to the workspace
        </Link>
      </StateMessage>
    );
  }
  return children(workspace);
}