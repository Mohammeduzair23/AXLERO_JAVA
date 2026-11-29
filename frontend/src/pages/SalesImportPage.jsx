import { useEffect, useReducer, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import StateMessage from '../components/ui/StateMessage';
import ImportSource from '../components/sales/ImportSource';
import ImportPreview from '../components/sales/ImportPreview';
import ImportProgress from '../components/sales/ImportProgress';
import useAsync from '../hooks/useAsync';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getWorkspace } from '../api/workspaceApi';
import { importSales } from '../api/salesApi';
import { parseApiError } from '../api/apiError';
import { BATCH_SIZE, generateSampleSales, MAX_FILE_BYTES, parseSalesCsv } from '../utils/salesCsv';
import { chunk } from '../utils/chunk';
import { hasRole } from '../utils/permissions';

export default function SalesImportPage() {
  const { workspaceId } = useParams();
  return <ImportView key={workspaceId} workspaceId={workspaceId} />;
}

function ImportView({ workspaceId }) {
  const { data: workspace, error, reload } = useAsync(() => getWorkspace(workspaceId), [workspaceId]);
  useDocumentTitle('Import sales data');

  if (error) {
    const notFound = error.status === 404;
    return (
      <StateMessage
        tone="error"
        title={notFound ? 'Workspace not found' : 'Couldn’t load this workspace'}
        text={notFound ? 'It may have been deleted, or you may not be a member of it.' : error.message}
        actionLabel={notFound ? undefined : 'Try again'}
        onAction={reload}
      >
        <Link to="/" className="btn btn--secondary btn--inline">
          Back to workspaces
        </Link>
      </StateMessage>
    );
  }

  if (!workspace) {
    return (
      <p className="loading-line" role="status">
        Loading…
      </p>
    );
  }

  if (!hasRole(workspace.role, 'EDITOR')) {
    return (
      <StateMessage
        tone="error"
        title="You can’t import data here"
        text="Only editors and owners can add sales data to this workspace."
      >
        <Link to={`/workspaces/${workspaceId}`} className="btn btn--secondary btn--inline">
          Back to the workspace
        </Link>
      </StateMessage>
    );
  }

  return <Importer workspace={workspace} />;
}

const initialState = {
  step: 'source', // source -> preview -> importing -> done
  problem: '',
  sourceLabel: '',
  parsed: null,
  importedBatches: 0,
  created: 0,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'rejected':
      return { ...initialState, problem: action.message };
    case 'parsed':
      return { ...initialState, step: 'preview', sourceLabel: action.sourceLabel, parsed: action.parsed };
    case 'reset':
      return initialState;
    case 'importing':
      return { ...state, step: 'importing', error: null };
    case 'progress':
      return { ...state, importedBatches: action.importedBatches, created: action.created };
    case 'done':
      return { ...state, step: 'done' };
    case 'failed':
      return { ...state, step: 'importing', error: action.error };
    default:
      return state;
  }
}

function Importer({ workspace }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false; // stops the batch loop if the person leaves the page
    };
  }, []);

  async function handleFile(file) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      dispatch({ type: 'rejected', message: `That file is larger than ${MAX_FILE_BYTES / (1024 * 1024)} MB. Split it into smaller files.` });
      return;
    }
    if (!/\.csv$/i.test(file.name)) {
      dispatch({ type: 'rejected', message: 'Choose a file that ends in .csv. In Excel, use Save As and pick “CSV UTF-8”.' });
      return;
    }
    const parsed = parseSalesCsv(await file.text());
    if (parsed.fatal) {
      dispatch({ type: 'rejected', message: parsed.fatal });
    } else if (parsed.totalRows === 0) {
      dispatch({ type: 'rejected', message: 'The file has a header row but no data rows.' });
    } else {
      dispatch({ type: 'parsed', sourceLabel: file.name, parsed });
    }
  }

  function handleSample() {
    const records = generateSampleSales();
    dispatch({ type: 'parsed', sourceLabel: 'Sample data', parsed: { records, problems: [], totalRows: records.length } });
  }

  async function runImport() {
    const batches = chunk(state.parsed.records, BATCH_SIZE);
    // Non-zero when retrying after a failure: continue from the failed batch instead of starting over.
    // (If a batch reached the server but its response was lost, that one batch could be sent twice.)
    let done = state.importedBatches;
    let created = state.created;
    dispatch({ type: 'importing' });
    try {
      for (; done < batches.length; done += 1) {
        if (!aliveRef.current) return;
        const result = await importSales(workspace.id, batches[done]);
        created += result.created;
        if (aliveRef.current) dispatch({ type: 'progress', importedBatches: done + 1, created });
      }
      if (aliveRef.current) dispatch({ type: 'done' });
    } catch (failure) {
      if (aliveRef.current) dispatch({ type: 'failed', error: parseApiError(failure) });
    }
  }

  const workspaceLink = `/workspaces/${workspace.id}`;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Workspaces</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <Link to={workspaceLink}>{workspace.name}</Link>
        <span className="crumbs__sep" aria-hidden="true">
          /
        </span>
        <span aria-current="page">Import sales data</span>
      </nav>

      <header className="page-head">
        <div>
          <h1 className="page-title">Import sales data</h1>
          <p className="page-sub">
            Add sales records to “{workspace.name}”. Widgets on your dashboards read from this data.
          </p>
        </div>
      </header>

      {state.step === 'source' && <ImportSource problem={state.problem} onFile={handleFile} onSample={handleSample} />}

      {state.step === 'preview' && (
        <ImportPreview
          sourceLabel={state.sourceLabel}
          parsed={state.parsed}
          onBack={() => dispatch({ type: 'reset' })}
          onImport={runImport}
        />
      )}

      {state.step === 'importing' && (
        <ImportProgress
          created={state.created}
          total={state.parsed.records.length}
          importedBatches={state.importedBatches}
          totalBatches={chunk(state.parsed.records, BATCH_SIZE).length}
          error={state.error}
          onRetry={runImport}
          backTo={
            <Link to={workspaceLink} className="btn btn--secondary btn--inline">
              Back to the workspace
            </Link>
          }
        />
      )}

      {state.step === 'done' && (
        <StateMessage
          title={`Imported ${state.created.toLocaleString('en-IN')} ${state.created === 1 ? 'record' : 'records'}`}
          text="Your dashboards use this data right away."
        >
          <div className="import__actions import__actions--start">
            <Link to={workspaceLink} className="btn btn--primary btn--inline">
              Back to the workspace
            </Link>
            <button type="button" className="btn btn--secondary btn--inline" onClick={() => dispatch({ type: 'reset' })}>
              Import more
            </button>
          </div>
        </StateMessage>
      )}
    </>
  );
}