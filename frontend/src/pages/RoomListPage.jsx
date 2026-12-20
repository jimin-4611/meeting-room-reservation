import { useEffect, useMemo, useState } from 'react'
import Chips from '../components/Chips.jsx'
import Icon from '../components/Icon.jsx'
import StatusBox from '../components/StatusBox.jsx'

const CAPACITY_OPTIONS = [
  { value: 0, label: '전체' },
  { value: 4, label: '4명 이상' },
  { value: 6, label: '6명 이상' },
  { value: 10, label: '10명 이상' },
  { value: 20, label: '20명 이상' },
]
const ALL = ''
const EMPTY_FILTER = { keyword: '', minCapacity: 0, location: ALL }

function normalize(text) {
  return text.replace(/\s+/g, '').toLowerCase()
}

export default function RoomListPage({ rooms, onRetry, onReserve, onShowReservations }) {
  const [filter, setFilter] = useState(EMPTY_FILTER)
  const [openId, setOpenId] = useState(null)

  const locationOptions = useMemo(() => {
    const locations = [...new Set(rooms.data.map((r) => r.location).filter(Boolean))]
    locations.sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }))
    return [{ value: ALL, label: '전체' }, ...locations.map((l) => ({ value: l, label: l }))]
  }, [rooms.data])

  const visible = useMemo(() => {
    const keyword = normalize(filter.keyword)
    return rooms.data.filter(
      (r) =>
        normalize(r.name).includes(keyword) &&
        r.capacity >= filter.minCapacity &&
        (filter.location === ALL || r.location === filter.location),
    )
  }, [rooms.data, filter])

  // 목록은 상자 안에서만 스크롤되므로, 펼친 카드의 버튼이 상자 아래로 가려지지 않게 보이는 곳까지 옮긴다.
  useEffect(() => {
    if (openId !== null) document.querySelector('.card--open')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [openId])

  const update = (patch) => setFilter((f) => ({ ...f, ...patch }))
  const filtered = filter.keyword !== '' || filter.minCapacity !== 0 || filter.location !== ALL

  return (
    <>
      <header className="page__head">
        <h1>회의실</h1>
        <p className="page__sub">회의실을 눌러 예약하거나 예약 현황을 볼 수 있어요.</p>
      </header>

      <section className="filters" aria-label="회의실 필터">
        <label className="search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="회의실 이름 검색"
            value={filter.keyword}
            onChange={(e) => update({ keyword: e.target.value })}
            aria-label="회의실 이름 검색"
          />
        </label>
        <div className="filters__row">
          <span className="filters__label">인원</span>
          <Chips label="인원" options={CAPACITY_OPTIONS} value={filter.minCapacity} onChange={(v) => update({ minCapacity: v })} />
        </div>
        <div className="filters__row">
          <span className="filters__label">층</span>
          <Chips label="층" options={locationOptions} value={filter.location} onChange={(v) => update({ location: v })} />
        </div>
      </section>

      <div className="results">
        {!rooms.loading && !rooms.error && (
          <div className="count">
            <span>
              회의실 <strong>{visible.length}</strong>개
            </span>
            {filtered && (
              <button type="button" className="link-btn" onClick={() => setFilter(EMPTY_FILTER)}>
                필터 초기화
              </button>
            )}
          </div>
        )}

        <div className="scroll-box" id="list-scroll">
          <StatusBox
            loading={rooms.loading}
            error={rooms.error}
            onRetry={onRetry}
            empty={visible.length === 0}
            emptyText="조건에 맞는 회의실이 없어요."
            emptyAction={
              <button type="button" className="btn btn--outline" onClick={() => setFilter(EMPTY_FILTER)}>
                필터 초기화
              </button>
            }
          />

          {!rooms.loading && !rooms.error && (
            <ul className="list">
              {visible.map((room) => {
                const open = openId === room.id
                return (
                  <li key={room.id} className={`card${open ? ' card--open' : ''}`}>
                    <button
                      type="button"
                      className="card__main"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : room.id)}
                    >
                      <span className="card__body">
                        <span className="card__title">{room.name}</span>
                        <span className="card__meta">
                          <span><Icon name="users" size={15} /> 최대 {room.capacity}명</span>
                          {room.location && <span><Icon name="pin" size={15} /> {room.location}</span>}
                        </span>
                      </span>
                      <Icon name="chevronDown" className="card__chev" />
                    </button>
                    {open && (
                      <div className="card__actions">
                        <button type="button" className="btn btn--primary" onClick={() => onReserve(room)}>
                          예약하기
                        </button>
                        <button type="button" className="btn btn--outline" onClick={() => onShowReservations(room.id)}>
                          예약현황보기
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
