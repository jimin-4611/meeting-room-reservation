import { useEffect, useRef, useState } from 'react'
import { createReservation, getReservations } from '../api/client.js'
import Calendar from '../components/Calendar.jsx'
import Icon from '../components/Icon.jsx'
import Popup from '../components/Popup.jsx'
import TimeSlots from '../components/TimeSlots.jsx'
import { RESET_REASON, nextSelection, rangeHasBlocked, reservedSlots } from '../utils/slotSelection.js'
import {
  SLOT_MINUTES,
  defaultReservationDate,
  durationLabel,
  formatDateLabel,
  isPastSlot,
  rangeToTimes,
  seoulNow,
  slotIndexOf,
} from '../utils/time.js'

const RESET_MESSAGE = {
  [RESET_REASON.BLOCKED]: '사이에 예약된 시간이 있어 새로 선택했어요.',
  [RESET_REASON.TOO_LONG]: '최대 4시간까지 이어서 선택할 수 있어 새로 선택했어요.',
}

function summary(date, selection) {
  if (!selection) return `${formatDateLabel(date)} · 시간을 선택해 주세요`
  const { startTime, endTime } = rangeToTimes(selection)
  const minutes = (selection.e - selection.s + 1) * SLOT_MINUTES
  return `${formatDateLabel(date)} · ${startTime} ~ ${endTime} (${durationLabel(minutes)})`
}

function validate(name, password) {
  const errors = {}
  const trimmed = name.trim()
  if (!trimmed) errors.name = '예약자 이름을 입력해 주세요.'
  else if (trimmed.length > 50) errors.name = '예약자 이름은 50자 이하로 입력해 주세요.'
  if (!/^\d{4}$/.test(password)) errors.password = '예약 비밀번호는 숫자 4자리로 입력해 주세요.'
  return errors
}

// 겹침이나 시간 규칙 위반(예: 고르는 사이 시작 시각이 지남)은 시간을 다시 골라야 하므로 1단계로 돌려보낸다.
// 이 응답들은 잘 보이도록 팝업으로 알린다. 제목은 코드별로, 본문은 서버 메시지를 그대로 쓴다.
const RESELECT_TITLE = {
  RESERVATION_CONFLICT: '이미 예약된 시간이에요',
  INVALID_TIME: '예약할 수 없는 시간이에요',
  PAST_TIME: '이미 지난 시간이에요',
}

export default function ReservationSheet({ room, onClose, onReserved }) {
  const today = seoulNow().date
  const [step, setStep] = useState(1)
  const [date, setDate] = useState(defaultReservationDate)
  const [selection, setSelection] = useState(null)
  const [hint, setHint] = useState(null)
  const [reload, setReload] = useState(0)
  const [reserved, setReserved] = useState({ loading: true, error: null, blocked: new Set() })
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [checking, setChecking] = useState(false)
  // 시간을 다시 골라야 하는 실패 알림 팝업 { title, message }
  const [notice, setNotice] = useState(null)
  // 날짜나 시간을 바꾸면 늘린다. '다음' 확인 중에 선택이 바뀌면 늦게 온 응답을 버리기 위해 쓴다.
  const checkSeq = useRef(0)
  const nameRef = useRef(null)

  useEffect(() => {
    let ignore = false
    getReservations({ roomId: room.id, date })
      .then((list) => {
        if (!ignore) setReserved({ loading: false, error: null, blocked: reservedSlots(list, slotIndexOf) })
      })
      .catch((e) => {
        if (!ignore) setReserved({ loading: false, error: e.message, blocked: new Set() })
      })
    return () => {
      ignore = true
    }
  }, [room.id, date, reload])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [onClose])

  useEffect(() => {
    if (step === 2) nameRef.current?.focus()
  }, [step])

  const now = seoulNow()
  const isDisabled = (i) =>
    reserved.loading || !!reserved.error || isPastSlot(date, i, now) || reserved.blocked.has(i)

  const refetch = () => {
    setReserved((r) => ({ ...r, loading: true, error: null }))
    setReload((n) => n + 1)
  }

  const changeDate = (next) => {
    if (next === date) return
    checkSeq.current += 1
    setDate(next)
    setSelection(null)
    setHint(null)
    setReserved({ loading: true, error: null, blocked: new Set() })
  }

  const pick = (i) => {
    checkSeq.current += 1
    const result = nextSelection(selection, i, isDisabled)
    setSelection(result.selection)
    setHint(result.reset ? { tone: 'warn', text: RESET_MESSAGE[result.reset] } : null)
  }

  // 이름과 비밀번호를 입력하기 전에 그사이 다른 사람이 예약했는지 다시 조회한다.
  // 입력을 마친 뒤에야 실패를 알게 되는 일을 줄이려는 사전 확인이다. 겹침은 서버가 예약 등록 때 잠금으로 막는다.
  const goNext = async () => {
    if (!selection) {
      setHint({ tone: 'warn', text: '시간을 먼저 선택해 주세요.' })
      return
    }
    const seq = ++checkSeq.current
    setChecking(true)
    setHint(null)
    try {
      const list = await getReservations({ roomId: room.id, date })
      if (seq !== checkSeq.current) return
      const blocked = reservedSlots(list, slotIndexOf)
      setReserved({ loading: false, error: null, blocked })
      if (rangeHasBlocked(selection, blocked)) {
        setSelection(null)
        setNotice({ title: RESELECT_TITLE.RESERVATION_CONFLICT, message: '방금 다른 사람이 예약한 시간이 있어요. 다른 시간을 선택해 주세요.' })
        return
      }
      if (isPastSlot(date, selection.s, seoulNow())) {
        setSelection(null)
        setNotice({ title: RESELECT_TITLE.PAST_TIME, message: '선택한 시작 시간이 지났어요. 다른 시간을 선택해 주세요.' })
        return
      }
      setSubmitError(null)
      setStep(2)
    } catch (e) {
      if (seq === checkSeq.current) setHint({ tone: 'error', text: `예약 현황을 확인하지 못했어요. ${e.message}` })
    } finally {
      setChecking(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validate(name, password)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      const created = await createReservation({
        roomId: room.id,
        date,
        ...rangeToTimes(selection),
        reserverName: name.trim(),
        password,
      })
      onReserved(created)
    } catch (err) {
      if (RESELECT_TITLE[err.code]) {
        setStep(1)
        setSelection(null)
        setHint(null)
        setNotice({ title: RESELECT_TITLE[err.code], message: `${err.message} 다른 시간을 선택해 주세요.` })
        refetch()
      } else {
        setSubmitError(err.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form inert={!!notice} className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onSubmit={submit} noValidate>
        <header className="sheet__head">
          <h2 id="sheet-title">예약하기</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="닫기">
            <Icon name="close" size={24} />
          </button>
        </header>

        <div className="sheet__body">
          <div className="room-info">
            <div className="room-info__meta">
              <Icon name="users" size={15} /> 최대 {room.capacity}명
              {room.location && <> · {room.location}</>}
              <span className="badge">09:00~18:00</span>
            </div>
            <div className="room-info__name">{room.name}</div>
          </div>

          <div className="sheet__summary">
            <Icon name="calendar" size={20} />
            <span data-testid="summary">{summary(date, selection)}</span>
          </div>

          {step === 1 ? (
            <>
              <Calendar value={date} today={today} onChange={changeDate} />
              {reserved.error ? (
                <div className="status status--error">
                  <p>{reserved.error}</p>
                  <button type="button" className="btn btn--outline" onClick={refetch}>
                    다시 시도
                  </button>
                </div>
              ) : (
                <div className="stack">
                  {reserved.loading && <p className="hint">예약된 시간을 불러오는 중…</p>}
                  <TimeSlots selection={selection} isDisabled={isDisabled} onPick={pick} />
                  <p className={`hint hint--${hint?.tone ?? 'none'}`} role="status" aria-live="polite">
                    {hint?.text}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="form">
              <label className="field">
                <span className="field__label">예약자 이름</span>
                <input
                  ref={nameRef}
                  type="text"
                  value={name}
                  maxLength={50}
                  placeholder="홍길동"
                  aria-invalid={!!errors.name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <span className="field__error">{errors.name}</span>}
              </label>
              <label className="field">
                <span className="field__label">예약 비밀번호 (숫자 4자리)</span>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={password}
                  placeholder="••••"
                  aria-invalid={!!errors.password}
                  onChange={(e) => setPassword(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
                {errors.password ? (
                  <span className="field__error">{errors.password}</span>
                ) : (
                  <span className="field__help">예약을 취소할 때 필요해요.</span>
                )}
              </label>
              {submitError && <p className="alert">{submitError}</p>}
            </div>
          )}
        </div>

        <footer className="sheet__foot">
          {step === 1 ? (
            <>
              <button key="close" type="button" className="btn btn--outline btn--lg" onClick={onClose}>
                닫기
              </button>
              <button key="next" type="button" className="btn btn--primary btn--lg" onClick={goNext} disabled={checking}>
                {checking ? '확인 중…' : '다음'}
              </button>
            </>
          ) : (
            <>
              <button key="prev" type="button" className="btn btn--outline btn--lg" onClick={() => setStep(1)} disabled={submitting}>
                이전
              </button>
              {/* key를 달리 줘서 '다음' 버튼 DOM이 submit 버튼으로 재사용되어 같은 클릭으로 제출되는 일을 막는다. */}
              <button key="submit" type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
                {submitting ? '예약 중…' : '예약하기'}
              </button>
            </>
          )}
        </footer>
      </form>
      {notice && (
        <Popup title={notice.title} onClose={() => setNotice(null)}>
          <p>{notice.message}</p>
        </Popup>
      )}
    </div>
  )
}
