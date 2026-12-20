import { useEffect, useMemo, useRef, useState } from 'react'
import { cancelReservation, getReservations } from '../api/client.js'
import Icon from '../components/Icon.jsx'
import ScrollRow from '../components/ScrollRow.jsx'
import StatusBox from '../components/StatusBox.jsx'
import {
  addDays,
  durationLabel,
  formatDateLabel,
  formatLongDateLabel,
  isEnded,
  seoulNow,
  toMinutes,
} from '../utils/time.js'

const UPCOMING = '' // 날짜 필터의 '오늘 이후'
// 더는 취소할 수 없는 예약: 알림을 띄우고 목록을 다시 불러온다.
const GONE_CODES = new Set(['ALREADY_CANCELED', 'ALREADY_ENDED', 'RESERVATION_NOT_FOUND'])
const ALL_ROOMS = ''

function normalize(text) {
  return text.replace(/\s+/g, '').toLowerCase()
}

function byDateTimeRoom(a, b) {
  return (
    a.date.localeCompare(b.date) ||
    a.startTime.localeCompare(b.startTime) ||
    a.roomName.localeCompare(b.roomName, 'ko', { numeric: true })
  )
}

function CancelForm({ reservation, onCanceled, onGone }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!/^\d{4}$/.test(password)) {
      setError('예약 비밀번호 숫자 4자리를 입력해 주세요.')
      inputRef.current?.focus()
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await cancelReservation(reservation.id, password)
      onCanceled()
    } catch (err) {
      if (GONE_CODES.has(err.code)) {
        onGone(err.message)
        return
      }
      if (err.code === 'INVALID_PASSWORD') setPassword('')
      setError(err.message)
      setSubmitting(false)
      inputRef.current?.focus()
    }
  }

  return (
    <form className="cancel" onSubmit={submit} noValidate>
      <label className="field">
        <span className="field__label">예약 비밀번호</span>
        <div className="cancel__row">
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="숫자 4자리"
            value={password}
            aria-invalid={!!error}
            onChange={(e) => setPassword(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
          <button type="submit" className="btn btn--danger" disabled={submitting}>
            {submitting ? '취소 중…' : '취소하기'}
          </button>
        </div>
        {error && <span className="field__error" role="alert">{error}</span>}
      </label>
    </form>
  )
}

export default function ReservationListPage({ rooms, filter, onFilterChange, onToast }) {
  const [result, setResult] = useState({ data: [], loading: true, error: null })
  const [reload, setReload] = useState(0)
  const [openId, setOpenId] = useState(null)
  const [cancelId, setCancelId] = useState(null)
  const today = seoulNow().date

  const { date, roomId, keyword } = filter

  useEffect(() => {
    let ignore = false
    const query = date ? { date, roomId } : { from: today, roomId }
    getReservations(query)
      .then((data) => !ignore && setResult({ data, loading: false, error: null }))
      .catch((e) => !ignore && setResult({ data: [], loading: false, error: e.message }))
    return () => {
      ignore = true
    }
  }, [date, roomId, today, reload])

  const refresh = () => {
    setResult((r) => ({ ...r, loading: true, error: null }))
    setOpenId(null)
    setCancelId(null)
    setReload((n) => n + 1)
  }

  const update = (patch) => {
    // 이미 고른 값을 다시 누르면 조회가 다시 돌지 않으므로 '불러오는 중'으로 바꾸지 않는다.
    if (Object.entries(patch).every(([k, v]) => filter[k] === v)) return
    setResult((r) => ({ ...r, loading: true, error: null }))
    setOpenId(null)
    setCancelId(null)
    onFilterChange((f) => ({ ...f, ...patch }))
  }

  const now = seoulNow()
  const visible = useMemo(() => {
    const word = normalize(keyword)
    return result.data.filter((r) => normalize(r.reserverName).includes(word)).sort(byDateTimeRoom)
  }, [result.data, keyword])

  const groups = useMemo(() => {
    const map = new Map()
    for (const r of visible) {
      if (!map.has(r.date)) map.set(r.date, [])
      map.get(r.date).push(r)
    }
    return [...map.entries()]
  }, [visible])

  // 회의실이 100개라 칩 대신 층별로 묶은 선택 상자를 쓴다. 층은 숫자 순(1층, 2층, … 10층)으로 정렬한다.
  const roomGroups = useMemo(() => {
    const map = new Map()
    for (const r of rooms.data) {
      const floor = r.location ?? '기타'
      if (!map.has(floor)) map.set(floor, [])
      map.get(floor).push(r)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, 'ko', { numeric: true }))
  }, [rooms.data])

  // 목록은 상자 안에서만 스크롤되므로, 펼친 줄과 비밀번호 입력창이 상자 아래로 가려지지 않게 보이는 곳까지 옮긴다.
  useEffect(() => {
    if (openId !== null) document.querySelector('.row--open')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [openId, cancelId])

  const toggle = (id) => {
    setOpenId(openId === id ? null : id)
    setCancelId(null)
  }

  const renderRow = (r) => {
    const open = openId === r.id
    const ended = isEnded(r, now)
    const minutes = toMinutes(r.endTime) - toMinutes(r.startTime)
    return (
      <li key={r.id} className={`row${open ? ' row--open' : ''}${ended ? ' row--ended' : ''}`}>
        <button type="button" className="row__main" aria-expanded={open} onClick={() => toggle(r.id)}>
          <span className="row__time">
            {r.startTime}
            <small>~{r.endTime}</small>
          </span>
          <span className="row__body">
            <span className="row__title">
              {r.roomName}
              {ended && <span className="tag">종료</span>}
            </span>
            <span className="row__meta">
              {r.reserverName} · {durationLabel(minutes)}
            </span>
          </span>
          <Icon name="chevronDown" className="row__chev" />
        </button>
        {open && (
          <div className="row__panel">
            {ended ? (
              <p className="hint">종료된 예약은 취소할 수 없어요.</p>
            ) : cancelId === r.id ? (
              <CancelForm
                reservation={r}
                onCanceled={() => {
                  onToast('예약을 취소했어요.')
                  refresh()
                }}
                onGone={(message) => {
                  onToast(message, 'error')
                  refresh()
                }}
              />
            ) : (
              <button type="button" className="btn btn--danger-outline" onClick={() => setCancelId(r.id)}>
                취소하기
              </button>
            )}
          </div>
        )}
      </li>
    )
  }

  return (
    <>
      <header className="page__head">
        <h1>예약 현황</h1>
        <p className="page__sub">예약을 눌러 취소할 수 있어요.</p>
      </header>

      <section className="filters" aria-label="예약 필터">
        <div className="filters__row">
          <span className="filters__label">날짜</span>
          <ScrollRow className="date-filter">
            <button
              type="button"
              className="icon-btn icon-btn--box"
              aria-label="이전 날"
              onClick={() => update({ date: addDays(date || today, -1) })}
            >
              <Icon name="chevronLeft" />
            </button>
            <input
              type="date"
              value={date}
              aria-label="날짜 선택"
              onChange={(e) => e.target.value && update({ date: e.target.value })}
            />
            <button
              type="button"
              className="icon-btn icon-btn--box"
              aria-label="다음 날"
              onClick={() => update({ date: addDays(date || today, 1) })}
            >
              <Icon name="chevronRight" />
            </button>
            <button
              type="button"
              className={`chip${date === today ? ' chip--on' : ''}`}
              onClick={() => update({ date: today })}
            >
              오늘
            </button>
            <button
              type="button"
              className={`chip${!date ? ' chip--on' : ''}`}
              onClick={() => update({ date: UPCOMING })}
            >
              오늘 이후
            </button>
          </ScrollRow>
        </div>
        <div className="filters__row">
          <span className="filters__label">회의실</span>
          <select
            className="select"
            aria-label="회의실"
            value={roomId ?? ALL_ROOMS}
            onChange={(e) => update({ roomId: e.target.value === ALL_ROOMS ? null : Number(e.target.value) })}
          >
            <option value={ALL_ROOMS}>전체 회의실</option>
            {roomGroups.map(([floor, list]) => (
              <optgroup key={floor} label={floor}>
                {list.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.capacity}명)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <label className="search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="예약자 이름 검색"
            aria-label="예약자 이름 검색"
            value={keyword}
            onChange={(e) => onFilterChange((f) => ({ ...f, keyword: e.target.value }))}
          />
        </label>
      </section>

      <div className="results">
        {!result.loading && !result.error && (
          <div className="count">
            <span>
              {date ? formatLongDateLabel(date) : '오늘 이후'} · 예약 <strong>{visible.length}</strong>건
            </span>
          </div>
        )}

        <div className="scroll-box" id="list-scroll">
          <StatusBox
            loading={result.loading}
            error={result.error}
            onRetry={refresh}
            empty={visible.length === 0}
            emptyText="조건에 맞는 예약이 없어요."
          />

          {!result.loading && !result.error && visible.length > 0 && (
            date ? (
              <ul className="list">{visible.map(renderRow)}</ul>
            ) : (
              groups.map(([date, list]) => (
                <section key={date} className="group">
                  <h2 className="group__title">
                    {formatDateLabel(date)}
                    {date === today && <span className="badge">오늘</span>}
                  </h2>
                  <ul className="list">{list.map(renderRow)}</ul>
                </section>
              ))
            )
          )}
        </div>
      </div>
    </>
  )
}
