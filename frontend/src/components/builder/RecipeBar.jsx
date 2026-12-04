import { useState } from 'react';
import { optionLabel, SLOT_BY_KIND } from '../../utils/widgetOptions';

/** One blank in the sentence. It only accepts the kind of option it is for. */
function Slot({ kind, value, dragging, onDrop, onClear }) {
  const slot = SLOT_BY_KIND[kind];
  const [over, setOver] = useState(false);
  const accepts = dragging?.kind === kind;
  const className = ['slot', value && 'is-filled', accepts && 'is-target', accepts && over && 'is-over']
    .filter(Boolean)
    .join(' ');

  return (
    <span
      className={className}
      data-slot={kind}
      role="group"
      aria-label={slot.title}
      onDragOver={(event) => {
        if (!accepts) return; // not calling preventDefault is what makes the browser refuse the drop
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        if (!accepts) return;
        event.preventDefault();
        setOver(false);
        onDrop(kind, dragging.value);
      }}
    >
      {value ? (
        <>
          <span className="slot__value">{optionLabel(kind, value)}</span>
          <button type="button" className="slot__clear" aria-label={`Clear ${slot.title}`} onClick={() => onClear(kind)}>
            ×
          </button>
        </>
      ) : (
        <span className="slot__placeholder">{slot.placeholder}</span>
      )}
    </span>
  );
}

/** "Show the [Sum] of [Amount] grouped by [Region] as a [Bar]": the widget, written as a sentence. */
export default function RecipeBar({ recipe, dragging, onDrop, onClear }) {
  const slotProps = (kind) => ({ kind, value: recipe[kind], dragging, onDrop, onClear });
  return (
    <div className="recipe" role="group" aria-label="Widget recipe">
      <span>Show the</span>
      <Slot {...slotProps('aggregationType')} />
      <span>of</span>
      <Slot {...slotProps('metricField')} />
      <span>grouped by</span>
      <Slot {...slotProps('groupByField')} />
      <span>as a</span>
      <Slot {...slotProps('chartType')} />
    </div>
  );
}