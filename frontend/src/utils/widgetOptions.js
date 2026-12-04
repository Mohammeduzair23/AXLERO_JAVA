import { AGGREGATION_LABELS, CHART_LABELS, GROUP_LABELS, METRIC_LABELS } from './labels';

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const optionsFrom = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label: capitalize(label) }));

/**
 * The four parts of a widget, in the order they read in the builder's sentence.
 * `kind` is also the property name on a widget, so a "recipe" and a widget share the same keys.
 */
export const SLOTS = [
  { kind: 'aggregationType', title: 'Calculation', placeholder: 'calculation', required: true, options: optionsFrom(AGGREGATION_LABELS) },
  { kind: 'metricField', title: 'Measure', placeholder: 'measure', required: true, options: optionsFrom(METRIC_LABELS) },
  { kind: 'groupByField', title: 'Group by', placeholder: 'group by (optional)', required: false, options: optionsFrom(GROUP_LABELS) },
  { kind: 'chartType', title: 'Chart', placeholder: 'chart', required: true, options: optionsFrom(CHART_LABELS) },
];

export const SLOT_BY_KIND = Object.fromEntries(SLOTS.map((slot) => [slot.kind, slot]));

export const optionLabel = (kind, value) =>
  SLOT_BY_KIND[kind].options.find((option) => option.value === value)?.label ?? value;