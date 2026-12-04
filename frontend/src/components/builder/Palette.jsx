import { SLOTS } from '../../utils/widgetOptions';

/**
 * Every option a widget can use. Each chip can be dragged onto the matching blank in the sentence,
 * or selected with a click or the keyboard (Enter / Space), so the builder works without a mouse or on a phone.
 * Chips are div[role=button] rather than <button>: Firefox does not start a drag from a <button>.
 */
export default function Palette({ recipe, onPick, onDragStart, onDragEnd }) {
  function handleKeyDown(event, kind, value) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPick(kind, value);
    }
  }

  return (
    <aside className="palette" aria-label="Widget options">
      <p className="palette__help">Drag an option onto the sentence, or select it.</p>
      {SLOTS.map((slot) => (
        <section key={slot.kind} className="palette__group" aria-labelledby={`palette-${slot.kind}`}>
          <h2 id={`palette-${slot.kind}`} className="palette__title">
            {slot.title}
          </h2>
          <ul className="palette__chips">
            {slot.options.map((option) => {
              const selected = recipe[slot.kind] === option.value;
              return (
                <li key={option.value}>
                  <div
                    role="button"
                    tabIndex={0}
                    draggable
                    data-chip={`${slot.kind}:${option.value}`}
                    className={`chip${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => onPick(slot.kind, option.value)}
                    onKeyDown={(event) => handleKeyDown(event, slot.kind, option.value)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', `${slot.kind}:${option.value}`); // Firefox needs data to start a drag
                      event.dataTransfer.effectAllowed = 'copy';
                      onDragStart({ kind: slot.kind, value: option.value });
                    }}
                    onDragEnd={onDragEnd}
                  >
                    {option.label}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </aside>
  );
}