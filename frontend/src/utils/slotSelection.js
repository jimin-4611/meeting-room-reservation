import { MAX_SLOTS } from './time.js'

export const RESET_REASON = {
  BLOCKED: 'BLOCKED',
  TOO_LONG: 'TOO_LONG',
}

/**
 * 시간 칩을 눌렀을 때의 다음 선택 범위를 정한다.
 * selection은 null 또는 { s, e } (양 끝을 포함하는 칸 번호), isDisabled(i)는 예약됐거나 지난 칸인지.
 * 반환값 { selection, reset }에서 reset은 기존 선택을 버리고 새로 고른 이유다. 없으면 null.
 */
export function nextSelection(selection, index, isDisabled) {
  if (isDisabled(index)) return { selection, reset: null }
  if (!selection) return { selection: { s: index, e: index }, reset: null }

  const { s, e } = selection
  if (s === e && index === s) return { selection: null, reset: null }
  if (index >= s && index <= e) return { selection: { s: index, e: index }, reset: null }

  const ns = Math.min(s, index)
  const ne = Math.max(e, index)
  for (let i = ns; i <= ne; i++) {
    if (isDisabled(i)) return { selection: { s: index, e: index }, reset: RESET_REASON.BLOCKED }
  }
  if (ne - ns + 1 > MAX_SLOTS) {
    return { selection: { s: index, e: index }, reset: RESET_REASON.TOO_LONG }
  }
  return { selection: { s: ns, e: ne }, reset: null }
}

/** 예약 목록에서 그 날짜에 막힌 칸 번호 집합을 만든다. */
export function reservedSlots(reservations, slotIndexOf) {
  const blocked = new Set()
  for (const r of reservations) {
    const from = slotIndexOf(r.startTime)
    const to = slotIndexOf(r.endTime)
    for (let i = from; i < to; i++) blocked.add(i)
  }
  return blocked
}

/** 선택 범위({ s, e }, 양 끝 포함) 안에 막힌 칸이 하나라도 있는지. */
export function rangeHasBlocked(selection, blocked) {
  for (let i = selection.s; i <= selection.e; i++) if (blocked.has(i)) return true
  return false
}
