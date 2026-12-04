import { useEffect, useReducer, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import StateMessage from '../components/ui/StateMessage';
import WorkspaceGate from '../components/layout/WorkspaceGate';
import ImportSource from '../components/sales/ImportSource';
import ImportPreview from '../components/sales/ImportPreview';
import ImportProgress from '../components/sales/ImportProgress';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { sendBatch, startImport } from '../api/salesApi';
import { parseApiError } from '../api/apiError';
import { BATCH_SIZE, generateSampleSales, MAX_FILE_BYTES, parseSalesCsv } from '../utils/salesCsv';
import { fingerprintRecords, sampleFingerprint } from '../utils/fingerprint';
import { chunk } from '../utils/chunk';
import { formatNumber } from '../utils/format';

export default function SalesImportPage() {
  const { workspaceId } = useParams();
  return <ImportView key={workspaceId} workspaceId={workspaceId} />;
}

function ImportView({ workspaceId }) {
  useDocumentTitle('Import sales data');
  return (
    <WorkspaceGate
      workspaceId={workspaceId}
      minRole="EDITOR"
      forbiddenTitle="You can’t import data here"
      forbiddenText="Only editors and owners can add sales data to this workspace."
    >
      {(workspace) => <Importer workspace={workspace} />}
    </WorkspaceGate>
  );
}

const initialState = {
  step: 'source', // source -> preview -> importing -> done
  problem: '', // why the chosen file could not be used (shown on the source step)
  blocked: '', // why this data cannot be imported (shown on the review step)
  sourceLabel: '',
  parsed: null, // { records, problems, totalRows, fingerprint, warning? }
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
      return { ...state, step: 'importing', blocked: '', error: null };
    case 'blocked':
      return { ...state, step: 'preview', blocked: action.message };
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

  /** Moves to the review step once the data has an identity (the fingerprint the server uses to spot repeats). */
  async function showReview(sourceLabel, parsed, makeFingerprint) {
    try {
      dispatch({ type: 'parsed', sourceLabel, parsed: { ...parsed, fingerprint: await makeFingerprint() } });
    } catch (failure) {
      dispatch({ type: 'rejected', message: failure.message });
    }
  }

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
      await showReview(file.name, parsed, () => fingerprintRecords(parsed.records));
    }
  }

  function handleSample() {
    const records = generateSampleSales();
    return showReview('Sample data', { records, problems: [], totalRows: records.length }, sampleFingerprint);
  }

  async function runImport() {
    const { records, fingerprint } = state.parsed;
    const batches = chunk(records, BATCH_SIZE);
    let started = false;
    dispatch({ type: 'importing' });
    try {
      // Safe to run again after a failure or a page reload: the server says which batch to send next,
      // and a batch it already has is never stored twice.
      let progress = await startImport(workspace.id, {
        contentHash: fingerprint,
        fileName: state.sourceLabel,
        totalRecords: records.length,
        totalBatches: batches.length,
      });
      started = true;
      if (aliveRef.current) {
        dispatch({ type: 'progress', importedBatches: progress.receivedBatches, created: progress.receivedRecords });
      }
      for (let next = progress.receivedBatches; next < batches.length; next += 1) {
        if (!aliveRef.current) return;
        progress = await sendBatch(workspace.id, progress.id, next, batches[next]);
        if (aliveRef.current) {
          dispatch({ type: 'progress', importedBatches: progress.receivedBatches, created: progress.receivedRecords });
        }
      }
      if (aliveRef.current) dispatch({ type: 'done' });
    } catch (failure) {
      if (!aliveRef.current) return;
      const parsed = parseApiError(failure);
      // A 409 on start means this exact data was already imported.
      dispatch(!started && parsed.status === 409 ? { type: 'blocked', message: parsed.message } : { type: 'failed', error: parsed });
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
          blocked={state.blocked}
          onBack={() => dispatch({ type: 'reset' })}
          onImport={runImport}
        />
      )}

      {state.step === 'importing' && (
        <ImportProgress
          created={state.created}
          total={state.parsed.records.length}
          importedBatches={state.importedBatches}
          totalBatches={Math.ceil(state.parsed.records.length / BATCH_SIZE)}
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
          title={`Imported ${formatNumber(state.created)} ${state.created === 1 ? 'record' : 'records'}`}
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