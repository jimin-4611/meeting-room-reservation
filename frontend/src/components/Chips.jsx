import ScrollRow from './ScrollRow.jsx'

/** 하나만 고르는 칩 묶음. options는 [{ value, label }]. 줄을 넘기지 않고 가로로 스크롤한다. */
export default function Chips({ label, options, value, onChange }) {
  return (
    <ScrollRow className="chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={`chip${o.value === value ? ' chip--on' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </ScrollRow>
  )
}
