import Icon from './Icon.jsx'

const ITEMS = [
  { view: 'rooms', label: '회의실', icon: 'door' },
  { view: 'reservations', label: '예약 현황', icon: 'calendar' },
]

export default function Remote({ view, onNavigate }) {
  return (
    <nav className="remote" aria-label="화면 이동">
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
      <button
        type="button"
        className="remote__btn"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <Icon name="up" size={20} />
        맨 위로
      </button>
    </nav>
  )
}
