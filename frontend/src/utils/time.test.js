import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SLOT_COUNT,
  addDays,
  defaultReservationDate,
  durationLabel,
  formatDateLabel,
  isEnded,
  isPastSlot,
  rangeToTimes,
  seoulNow,
  slotLabel,
} from './time.js'

test('09:00~18:00은 30분 칸 18개이고 마지막 칸은 17:30이다', () => {
  assert.equal(SLOT_COUNT, 18)
  assert.equal(slotLabel(0), '09:00')
  assert.equal(slotLabel(SLOT_COUNT - 1), '17:30')
})

test('칸 범위의 종료 시각은 마지막 칸의 끝이다', () => {
  assert.deepEqual(rangeToTimes({ s: 13, e: 17 }), { startTime: '15:30', endTime: '18:00' })
})

test('이용 시간 길이 표시', () => {
  assert.equal(durationLabel(150), '2시간 30분')
  assert.equal(durationLabel(240), '4시간')
  assert.equal(durationLabel(30), '30분')
})

test('한국 시간 기준으로 날짜와 분을 계산한다 (UTC 15:10은 다음 날 00:10)', () => {
  assert.deepEqual(seoulNow(new Date('2026-12-20T15:10:00Z')), { date: '2026-12-21', minutes: 10 })
})

test('날짜 더하기는 월과 연도를 넘긴다', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
})

test('날짜 표시는 요일을 붙인다', () => {
  assert.equal(formatDateLabel('2026-12-21'), '12. 21. (월)')
})

test('오늘은 시작 시각이 현재 이전이거나 같은 칸이 지난 칸이다', () => {
  const now = { date: '2026-12-21', minutes: 10 * 60 }
  assert.equal(isPastSlot('2026-12-21', 2, now), true)
  assert.equal(isPastSlot('2026-12-21', 3, now), false)
  assert.equal(isPastSlot('2026-12-20', 17, now), true)
  assert.equal(isPastSlot('2026-12-22', 0, now), false)
})

test('종료 시각이 지난 예약만 종료로 본다', () => {
  const now = { date: '2026-12-21', minutes: 11 * 60 }
  assert.equal(isEnded({ date: '2026-12-21', endTime: '11:00' }, now), true)
  assert.equal(isEnded({ date: '2026-12-21', endTime: '11:30' }, now), false)
  assert.equal(isEnded({ date: '2026-12-20', endTime: '18:00' }, now), true)
})

test('오늘 남은 칸이 없으면 예약 화면의 처음 날짜는 다음 날이다', () => {
  assert.equal(defaultReservationDate({ date: '2026-12-31', minutes: 17 * 60 + 29 }), '2026-12-31')
  assert.equal(defaultReservationDate({ date: '2026-12-31', minutes: 17 * 60 + 30 }), '2027-01-01')
})
