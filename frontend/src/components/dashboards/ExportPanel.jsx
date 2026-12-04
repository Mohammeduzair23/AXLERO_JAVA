import { useState } from 'react';
import TextField from '../auth/TextField';
import { exportDashboard } from '../../api/dashboardApi';
import { parseApiError } from '../../api/apiError';
import { dashboardFileName, saveBlob } from '../../utils/download';

/** Downloads the dashboard's data as an Excel file, for all dates or a date range. Any member can export. */
export default function ExportPanel({ workspaceId, dashboardId, dashboardName }) {
  const [dates, setDates] = useState({ dateFrom: '', dateTo: '' });
  const [rangeError, setRangeError] = useState('');
  const [failure, setFailure] = useState('');
  const [exporting, setExporting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setDates((current) => ({ ...current, [name]: value }));
    setRangeError('');
  }

  async function handleExport(event) {
    event.preventDefault();
    if (exporting) return;
    setFailure('');
    if (dates.dateFrom && dates.dateTo && dates.dateFrom > dates.dateTo) {
      setRangeError('The start date cannot be after the end date.');
      return;
    }
    setExporting(true);
    try {
      saveBlob(await exportDashboard(workspaceId, dashboardId, dates.dateFrom, dates.dateTo), dashboardFileName(dashboardName));
    } catch (error) {
      setFailure(parseApiError(error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="export-title">
      <div className="panel__head">
        <h2 id="export-title" className="panel__title">
          Export to Excel
        </h2>
      </div>
      <form className="export-form" onSubmit={handleExport} noValidate>
        {failure && (
          <div className="form-alert export-form__alert" role="alert">
            {failure}
          </div>
        )}
        <TextField label="From" name="dateFrom" type="date" value={dates.dateFrom} onChange={handleChange} />
        <TextField label="To" name="dateTo" type="date" value={dates.dateTo} onChange={handleChange} error={rangeError} />
        <div className="field">
          <span className="field__label export-form__spacer" aria-hidden="true">
            &nbsp;
          </span>
          <button type="submit" className="btn btn--secondary btn--inline" disabled={exporting} aria-busy={exporting}>
            {exporting && <span className="btn__spinner btn__spinner--dark" aria-hidden="true" />}
            {exporting ? 'Exporting…' : 'Export Excel'}
          </button>
        </div>
        <p className="export-form__note">Leave both dates empty to export all data.</p>
      </form>
    </section>
  );
}