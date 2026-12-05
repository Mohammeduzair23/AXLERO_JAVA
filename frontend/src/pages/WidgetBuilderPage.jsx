import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ResourceError from '../components/ui/ResourceError';
import TextField from '../components/auth/TextField';
import WorkspaceGate from '../components/layout/WorkspaceGate';
import Palette from '../components/builder/Palette';
import RecipeBar from '../components/builder/RecipeBar';
import ChartPreview from '../components/builder/ChartPreview';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { createWidget, getDashboard, listWidgets, updateWidget } from '../api/dashboardApi';
import { useToast } from '../context/ToastContext';
import { runMetricQuery } from '../api/metricsApi';
import { parseApiError } from '../api/apiError';
import { SLOT_BY_KIND } from '../utils/widgetOptions';
import {
  EMPTY_RECIPE,
  recipeFromWidget,
  recipeStatus,
  suggestTitle,
  toMetricQuery,
  toWidgetPayload,
  validateWidgetTitle,
} from '../utils/widgetRecipe';
import { focusFirstInvalid } from '../utils/validators';
import { nextDisplayOrder } from '../utils/widgetsOrder';

export default function WidgetBuilderPage() {
  const { workspaceId, dashboardId, widgetId } = useParams();
  return (
    <WorkspaceGate
      workspaceId={workspaceId}
      minRole="EDITOR"
      forbiddenTitle="You can’t change dashboards here"
      forbiddenText="Only editors and owners can add or change widgets."
    >
      {(workspace) => (
        <BuilderLoader
          key={`${dashboardId}/${widgetId ?? 'new'}`}
          workspace={workspace}
          dashboardId={dashboardId}
          widgetId={widgetId}
        />
      )}
    </WorkspaceGate>
  );
}

/** Loads what the builder needs: the dashboard, and the widgets (to find the one being edited, or to number a new one). */
function BuilderLoader({ workspace, dashboardId, widgetId }) {
  const dashboard = useAsync(() => getDashboard(workspace.id, dashboardId), [workspace.id, dashboardId]);
  const widgets = useAsync(() => listWidgets(workspace.id, dashboardId), [workspace.id, dashboardId]);

  const failure = dashboard.error ?? widgets.error;
  if (failure) {
    return (
      <ResourceError
        error={failure}
        resource="dashboard"
        onRetry={() => {
          dashboard.reload();
          widgets.reload();
        }}
        backTo={`/workspaces/${workspace.id}`}
        backLabel="Back to the workspace"
      />
    );
  }
  if (!dashboard.data || !widgets.data) {
    return (
      <p className="loading-line" role="status">
        Loading…
      </p>
    );
  }

  const existing = widgetId ? widgets.data.find((widget) => widget.id === widgetId) : null;
  if (widgetId && !existing) {
    return (
      <ResourceError
        error={{ status: 404, message: '' }}
        resource="widget"
        backTo={`/workspaces/${workspace.id}/dashboards/${dashboardId}`}
        backLabel="Back to the dashboard"
      />
    );
  }

  return (
    <WidgetBuilder workspace={workspace} dashboard={dashboard.data} existing={existing} newOrder={nextDisplayOrder(widgets.data)} />
  );
}

function WidgetBuilder({ workspace, dashboard, existing, newOrder }) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [recipe, setRecipe] = useState(() => (existing ? recipeFromWidget(existing) : EMPTY_RECIPE));
  const [title, setTitle] = useState(existing?.title ?? '');
  // Until the person types their own title, it follows the recipe ("Sum of amount by region").
  const [titleTouched, setTitleTouched] = useState(Boolean(existing));
  const [dragging, setDragging] = useState(null);
  const [titleError, setTitleError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formElement, setFormElement] = useState(null);
  useDocumentTitle(existing ? 'Edit widget' : 'Add widget');

  const status = recipeStatus(recipe);
  // The chart type is not part of the query, so switching between charts never reloads the data.
  const preview = useAsync(
    () => runMetricQuery(workspace.id, toMetricQuery(recipe)),
    [recipe.aggregationType, recipe.metricField, recipe.groupByField],
    { enabled: status.ready },
  );

  const dashboardLink = `/workspaces/${workspace.id}/dashboards/${dashboard.id}`;

  function updateRecipe(kind, value) {
    const next = { ...recipe, [kind]: value };
    setRecipe(next);
    if (!titleTouched) setTitle(suggestTitle(next));
  }

  function handlePick(kind, value) {
    // Selecting the chosen option again clears it, but only for the optional part.
    if (recipe[kind] === value) {
      if (!SLOT_BY_KIND[kind].required) updateRecipe(kind, null);
      return;
    }
    updateRecipe(kind, value);
  }

  function handleTitleChange(event) {
    const { value } = event.target;
    setTitle(value);
    setTitleTouched(value !== ''); // clearing the field hands the title back to the suggestion
    if (titleError) setTitleError('');
  }

  async function handleSave(event) {
    event.preventDefault();
    if (submitting || !status.ready) return;
    const problem = validateWidgetTitle(title);
    if (problem) {
      setTitleError(problem);
      focusFirstInvalid(formElement);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const payload = toWidgetPayload(recipe, title, existing?.displayOrder ?? newOrder);
      if (existing) await updateWidget(workspace.id, dashboard.id, existing.id, payload);
      else await createWidget(workspace.id, dashboard.id, payload);
      notify(existing ? 'Widget updated.' : 'Widget added.');
      navigate(dashboardLink);
    } catch (failure) {
      const parsed = parseApiError(failure);
      setTitleError(parsed.fieldErrors.title ?? '');
      if (!parsed.fieldErrors.title) setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Workspaces</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <Link to={`/workspaces/${workspace.id}`}>{workspace.name}</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <Link to={dashboardLink}>{dashboard.name}</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <span aria-current="page">{existing ? 'Edit widget' : 'Add widget'}</span>
      </nav>

      <header className="page-head">
        <div>
          <h1 className="page-title">{existing ? 'Edit widget' : 'Add a widget'}</h1>
          <p className="page-sub">Build the sentence, check the preview, then save it to “{dashboard.name}”.</p>
        </div>
      </header>

      <div className="builder">
        <Palette
          recipe={recipe}
          onPick={handlePick}
          onDragStart={setDragging}
          onDragEnd={() => setDragging(null)}
        />

        <div className="builder__canvas">
          <RecipeBar recipe={recipe} dragging={dragging} onDrop={updateRecipe} onClear={(kind) => updateRecipe(kind, null)} />

          <form ref={setFormElement} className="builder__form" onSubmit={handleSave} noValidate>
            {formError && (
              <div className="form-alert" role="alert">
                {formError}
              </div>
            )}
            <TextField
              label="Widget title"
              name="title"
              value={title}
              onChange={handleTitleChange}
              error={titleError}
              maxLength={100}
            />
            <ChartPreview
              recipe={recipe}
              status={status}
              preview={preview}
              importLink={`/workspaces/${workspace.id}/import`}
            />
            <div className="builder__actions">
              <Link to={dashboardLink} className="btn btn--secondary btn--inline">
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn--primary btn--inline"
                disabled={!status.ready || submitting}
                aria-busy={submitting}
              >
                {submitting && <span className="btn__spinner" aria-hidden="true" />}
                {existing ? 'Save changes' : 'Add widget'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}