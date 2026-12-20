import { useState } from 'react'
import Icon from './Icon.jsx'
import { WEEKDAYS } from '../utils/time.js'

function monthKey(year, month) {
  return year * 12 + month
}

function pad(n) {
  return String(n).padStart(2, '0')
}

/** value, today는 'YYYY-MM-DD'. today 이전 날짜와 이번 달 이전 달은 고를 수 없다. */
export default function Calendar({ value, today, onChange }) {
  const [view, setView] = useState(() => {
    const [y, m] = value.split('-').map(Number)
    return { year: y, month: m - 1 }
  })
  const [ty, tm] = today.split('-').map(Number)
  const canGoPrev = monthKey(view.year, view.month) > monthKey(ty, tm - 1)

  const move = (delta) => {
    const k = monthKey(view.year, view.month) + delta
    setView({ year: Math.floor(k / 12), month: k % 12 })
  }

  const firstDay = new Date(Date.UTC(view.year, view.month, 1)).getUTCDay()
  const days = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate()
  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(<div key={`b${i}`} />)
  for (let d = 1; d <= days; d++) {
    const iso = `${view.year}-${pad(view.month + 1)}-${pad(d)}`
    const past = iso < today
    const cls = ['cal__day']
    if (iso === value) cls.push('cal__day--on')
    cells.push(
      <button
        key={iso}
        type="button"
        className={cls.join(' ')}
        disabled={past}
        aria-pressed={iso === value}
        aria-label={`${view.month + 1}월 ${d}일`}
        onClick={() => onChange(iso)}
      >
        {d}
        {iso === today && <small>오늘</small>}
      </button>,
    )
  }

  return (
    <div className="cal">
      <div className="cal__head">
        <span className="cal__title">
          {view.year}. {pad(view.month + 1)}
        </span>
        <div className="cal__nav">
          <button type="button" className="icon-btn" disabled={!canGoPrev} onClick={() => move(-1)} aria-label="이전 달">
            <Icon name="chevronLeft" size={22} />
          </button>
          <button type="button" className="icon-btn" onClick={() => move(1)} aria-label="다음 달">
            <Icon name="chevronRight" size={22} />
          </button>
        </div>
      </div>
      <div className="cal__grid">
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal__wd">
            {w}
          </div>
        ))}
        {cells}
      </div>
    </div>
  )
}
