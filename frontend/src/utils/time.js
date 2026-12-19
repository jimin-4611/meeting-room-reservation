export const OPEN_MINUTES = 9 * 60
export const CLOSE_MINUTES = 18 * 60
export const SLOT_MINUTES = 30
export const SLOT_COUNT = (CLOSE_MINUTES - OPEN_MINUTES) / SLOT_MINUTES
export const MAX_SLOTS = (4 * 60) / SLOT_MINUTES

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function toHHMM(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function slotStart(index) {
  return OPEN_MINUTES + index * SLOT_MINUTES
}

export function slotLabel(index) {
  return toHHMM(slotStart(index))
}

export function slotIndexOf(hhmm) {
  return (toMinutes(hhmm) - OPEN_MINUTES) / SLOT_MINUTES
}

/** 선택한 칸 범위 [s, e]를 API의 시작·종료 시각으로 바꾼다. 종료는 마지막 칸의 끝이다. */
export function rangeToTimes(range) {
  return { startTime: slotLabel(range.s), endTime: toHHMM(slotStart(range.e) + SLOT_MINUTES) }
}

export function durationLabel(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return `${h}시간 ${m}분`
  return h ? `${h}시간` : `${m}분`
}

// 서버가 Asia/Seoul 기준으로 지난 시간을 막으므로, 브라우저 시간대와 무관하게 같은 기준으로 계산한다.
const seoulFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function seoulNow(date = new Date()) {
  const parts = Object.fromEntries(seoulFormat.formatToParts(date).map((p) => [p.type, p.value]))
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

/** 'YYYY-MM-DD' 문자열을 다룬다. Date 객체의 시간대 문제를 피하려고 계산은 UTC 자정 기준으로 한다. */
export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function formatISO(date) {
  return date.toISOString().slice(0, 10)
}

export function addDays(iso, days) {
  const d = parseDate(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return formatISO(d)
}

export function weekdayOf(iso) {
  return parseDate(iso).getUTCDay()
}

export function formatDateLabel(iso) {
  const d = parseDate(iso)
  return `${d.getUTCMonth() + 1}. ${d.getUTCDate()}. (${WEEKDAYS[d.getUTCDay()]})`
}

export function formatLongDateLabel(iso) {
  const d = parseDate(iso)
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAYS[d.getUTCDay()]})`
}

export { WEEKDAYS }

/** 예약 종료 시각이 지났는지. 지난 예약은 취소 버튼을 보여 주지 않는다. */
export function isEnded(reservation, now = seoulNow()) {
  if (reservation.date !== now.date) return reservation.date < now.date
  return toMinutes(reservation.endTime) <= now.minutes
}

/** 오늘이면 시작 시각이 현재 이전인 칸, 지난 날짜면 모든 칸이 지난 칸이다. */
export function isPastSlot(dateIso, index, now = seoulNow()) {
  if (dateIso !== now.date) return dateIso < now.date
  return slotStart(index) <= now.minutes
}

/** 예약하기 화면의 처음 날짜. 오늘 남은 칸이 없으면(17:30 이후) 다음 날로 잡는다. */
export function defaultReservationDate(now = seoulNow()) {
  return isPastSlot(now.date, SLOT_COUNT - 1, now) ? addDays(now.date, 1) : now.date
}
