export const MAX_PIE_SLICES = 12;
const MAX_BARS = 40;

/** A gentle warning when a chart type is a poor fit for how many groups came back; null when fine. */
export function chartFitNotice(chartType, pointCount) {
  if (chartType === 'PIE' && pointCount > MAX_PIE_SLICES) {
    return `A pie chart is hard to read with ${pointCount} slices. A bar chart suits this better.`;
  }
  if (chartType === 'BAR' && pointCount > MAX_BARS) {
    return `${pointCount} bars will be crowded. A line chart suits this better.`;
  }
  return null;
}