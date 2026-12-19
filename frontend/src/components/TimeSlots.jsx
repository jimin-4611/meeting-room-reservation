import { SLOT_COUNT, slotLabel } from '../utils/time.js'

const NOON_INDEX = 6 // 12:00 칸

function slotClass(i, selection, disabled) {
  if (disabled) return 'slot slot--off'
  if (!selection || i < selection.s || i > selection.e) return 'slot'
  return i === selection.s || i === selection.e ? 'slot slot--on' : 'slot slot--mid'
}

export default function TimeSlots({ selection, isDisabled, onPick }) {
  const group = (title, from, to) => {
    const items = []
    for (let i = from; i < to; i++) {
      const disabled = isDisabled(i)
      const selected = !!selection && i >= selection.s && i <= selection.e
      items.push(
        <button
          key={i}
          type="button"
          className={slotClass(i, selection, disabled)}
          disabled={disabled}
          aria-pressed={selected}
          onClick={() => onPick(i)}
        >
          {slotLabel(i)}
        </button>,
      )
    }
    return (
      <div className="slots__group">
        <div className="slots__title">{title}</div>
        <div className="slots__grid">{items}</div>
      </div>
    )
  }

  return (
    <div className="slots">
      {group('오전', 0, NOON_INDEX)}
      {group('오후', NOON_INDEX, SLOT_COUNT)}
    </div>
  )
}
