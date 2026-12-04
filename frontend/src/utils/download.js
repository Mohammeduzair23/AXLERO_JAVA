/** Turns a name into something safe for a file name: "Q1 Sales / Overview!" -> "q1-sales-overview". */
const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

const pad = (n) => String(n).padStart(2, '0');

/** "q1-overview-2026-11-29.xlsx": the dashboard's name and today's date (the person's local date). */
export function dashboardFileName(name, date = new Date()) {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${slug(name) || 'dashboard'}-${day}.xlsx`;
}

/** Saves a Blob as a file, as if the person had clicked a download link. */
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}