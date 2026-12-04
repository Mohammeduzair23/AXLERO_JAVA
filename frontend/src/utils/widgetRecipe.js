import { AGGREGATION_LABELS, CHART_LABELS, GROUP_LABELS, METRIC_LABELS } from './labels.js';

/** What the builder edits: the same four properties a saved widget has. */
export const EMPTY_RECIPE = { aggregationType: null, metricField: null, groupByField: null, chartType: null };

const joinWithAnd = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/**
 * Can this recipe be previewed and saved? Rules:
 * a KPI is one number, so it cannot be grouped; every other chart needs a grouping to have anything to draw.
 */
export function recipeStatus(recipe) {
  const missing = [];
  if (!recipe.aggregationType) missing.push('a calculation');
  if (!recipe.metricField) missing.push('a measure');
  if (!recipe.chartType) missing.push('a chart');
  if (missing.length > 0) return { ready: false, message: `Choose ${joinWithAnd(missing)} to see a preview.` };

  if (recipe.chartType === 'KPI' && recipe.groupByField) {
    return { ready: false, message: 'A KPI shows one number. Remove the grouping, or pick a different chart.' };
  }
  if (recipe.chartType !== 'KPI' && !recipe.groupByField) {
    return { ready: false, message: `A ${CHART_LABELS[recipe.chartType].toLowerCase()} chart needs a grouping, like region or product.` };
  }
  return { ready: true, message: '' };
}

/** "Sum of amount by region" */
export function suggestTitle(recipe) {
  if (!recipe.aggregationType || !recipe.metricField) return '';
  const base = `${AGGREGATION_LABELS[recipe.aggregationType]} of ${METRIC_LABELS[recipe.metricField]}`;
  return recipe.groupByField ? `${base} by ${GROUP_LABELS[recipe.groupByField]}` : base;
}

export function validateWidgetTitle(title) {
  const value = title.trim();
  if (!value) return 'Give the widget a title.';
  if (value.length > 100) return 'Use 100 characters or fewer.';
  return '';
}

/** The body of the live-preview request. */
export const toMetricQuery = (recipe) => ({
  metricField: recipe.metricField,
  aggregationType: recipe.aggregationType,
  groupBy: recipe.groupByField,
});

/** The body of the create / update widget request. */
export const toWidgetPayload = (recipe, title, displayOrder) => ({
  title: title.trim(),
  metricField: recipe.metricField,
  aggregationType: recipe.aggregationType,
  groupByField: recipe.groupByField ?? null,
  chartType: recipe.chartType,
  displayOrder,
});

export const recipeFromWidget = (widget) => ({
  aggregationType: widget.aggregationType,
  metricField: widget.metricField,
  groupByField: widget.groupByField ?? null,
  chartType: widget.chartType,
});

/** True when a query response answers this exact recipe (it echoes the query), so a stale response is never drawn. */
export const isCurrent = (response, recipe) =>
  response.aggregationType === recipe.aggregationType &&
  response.metricField === recipe.metricField &&
  (response.groupBy ?? null) === (recipe.groupByField ?? null);