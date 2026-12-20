import { useState } from 'react'
import Icon from './Icon.jsx'

const ITEMS = [
  { view: 'rooms', label: '회의실', icon: 'door' },
  { view: 'reservations', label: '예약 현황', icon: 'calendar' },
]
const STORAGE_KEY = 'remote-open'

function readOpen() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'false'
  } catch {
    return true
  }
}

/** 화면 이동 리모컨. 접기 버튼으로 화면 이동 버튼들을 접고 편다. 접힘 상태는 새로고침해도 유지한다. */
export default function Remote({ view, onNavigate }) {
  const [open, setOpen] = useState(readOpen)

  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(STORAGE_KEY, String(!o))
      } catch {
        // 저장소를 못 써도 접고 펴기는 그대로 동작한다.
      }
      return !o
    })
  }

  return (
    <nav className={`remote${open ? ' remote--open' : ''}`} aria-label="화면 이동">
      <button
        type="button"
        className="remote__btn remote__toggle"
        aria-expanded={open}
        aria-controls="remote-items"
        onClick={toggle}
      >
        <Icon name="chevronDown" size={20} className="remote__toggle-icon" />
        {open ? '접기' : '메뉴'}
      </button>
      {/* 접힌 동안에는 inert로 Tab 이동과 클릭을 막는다. */}
      <div id="remote-items" className="remote__items" inert={!open}>
        <div className="remote__items-inner">
          <div className="remote__list">
            {ITEMS.map((item) => (
              <button
                key={item.view}
                type="button"
                className={`remote__btn${view === item.view ? ' remote__btn--on' : ''}`}
                aria-current={view === item.view ? 'page' : undefined}
                onClick={() => onNavigate(item.view)}
              >
                <Icon name={item.icon} size={20} />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
