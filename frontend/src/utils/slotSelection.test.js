import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextSelection, rangeHasBlocked, reservedSlots, RESET_REASON } from './slotSelection.js'
import { slotIndexOf } from './time.js'

const none = () => false
const idx = slotIndexOf

test('빈 상태에서 누르면 그 칸 하나가 선택된다', () => {
  assert.deepEqual(nextSelection(null, idx('10:00'), none), { selection: { s: 2, e: 2 }, reset: null })
})

test('15:30 다음 17:30을 누르면 사이 칸이 모두 선택되어 15:30~18:00이 된다', () => {
  const first = nextSelection(null, idx('15:30'), none).selection
  const { selection, reset } = nextSelection(first, idx('17:30'), none)
  assert.deepEqual(selection, { s: idx('15:30'), e: idx('17:30') })
  assert.equal(reset, null)
})

test('앞쪽 칸을 눌러도 범위가 늘어난다', () => {
  const { selection } = nextSelection({ s: idx('14:00'), e: idx('14:30') }, idx('13:00'), none)
  assert.deepEqual(selection, { s: idx('13:00'), e: idx('14:30') })
})

test('8칸(4시간)까지는 이어서 선택된다', () => {
  const { selection, reset } = nextSelection({ s: 0, e: 0 }, 7, none)
  assert.deepEqual(selection, { s: 0, e: 7 })
  assert.equal(reset, null)
})

test('8칸을 넘으면 기존 선택을 지우고 누른 칸부터 새로 선택한다', () => {
  const { selection, reset } = nextSelection({ s: 0, e: 0 }, 8, none)
  assert.deepEqual(selection, { s: 8, e: 8 })
  assert.equal(reset, RESET_REASON.TOO_LONG)
})

test('사이에 비활성 칸이 있으면 기존 선택을 지우고 누른 칸부터 새로 선택한다', () => {
  const disabled = (i) => i === 4
  const { selection, reset } = nextSelection({ s: 2, e: 3 }, 6, disabled)
  assert.deepEqual(selection, { s: 6, e: 6 })
  assert.equal(reset, RESET_REASON.BLOCKED)
})

test('비활성 칸 판정이 8칸 초과보다 먼저다', () => {
  const disabled = (i) => i === 3
  const { reset } = nextSelection({ s: 0, e: 0 }, 12, disabled)
  assert.equal(reset, RESET_REASON.BLOCKED)
})

test('비활성 칸을 누르면 선택이 바뀌지 않는다', () => {
  const current = { s: 2, e: 3 }
  const { selection, reset } = nextSelection(current, 5, (i) => i === 5)
  assert.equal(selection, current)
  assert.equal(reset, null)
})

test('범위 안쪽 칸을 누르면 그 칸 하나로 다시 선택된다', () => {
  const { selection } = nextSelection({ s: 2, e: 6 }, 4, none)
  assert.deepEqual(selection, { s: 4, e: 4 })
})

test('한 칸만 선택된 상태에서 같은 칸을 누르면 선택이 풀린다', () => {
  assert.deepEqual(nextSelection({ s: 3, e: 3 }, 3, none), { selection: null, reset: null })
})

test('예약 10:00~11:30은 10:00, 10:30, 11:00 칸을 막고 11:30은 막지 않는다', () => {
  const blocked = reservedSlots([{ startTime: '10:00', endTime: '11:30' }], slotIndexOf)
  assert.deepEqual([...blocked].sort((a, b) => a - b), [idx('10:00'), idx('10:30'), idx('11:00')])
  assert.equal(blocked.has(idx('11:30')), false)
})

test('선택 범위 안에 막힌 칸이 있으면 true, 경계 밖이면 false', () => {
  const blocked = new Set([4, 5])
  assert.equal(rangeHasBlocked({ s: 2, e: 4 }, blocked), true)
  assert.equal(rangeHasBlocked({ s: 5, e: 5 }, blocked), true)
  assert.equal(rangeHasBlocked({ s: 0, e: 3 }, blocked), false)
  assert.equal(rangeHasBlocked({ s: 6, e: 9 }, blocked), false)
})
