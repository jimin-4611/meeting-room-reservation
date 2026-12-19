const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

const NETWORK_MESSAGE = '서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.'

async function request(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_MESSAGE)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.code ?? 'UNKNOWN_ERROR',
      data?.message ?? '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
    )
  }
  return data
}

export function getRooms() {
  return request('/api/rooms')
}

/** date(그날), from(그날부터 이후), roomId 중 하나 이상이 있어야 한다. date와 from은 함께 쓰지 않는다. */
export function getReservations({ date, from, roomId }) {
  const params = new URLSearchParams()
  if (roomId != null) params.set('roomId', roomId)
  if (date) params.set('date', date)
  if (from) params.set('from', from)
  return request(`/api/reservations?${params}`)
}

export function createReservation(payload) {
  return request('/api/reservations', { method: 'POST', body: payload })
}

export function cancelReservation(id, password) {
  return request(`/api/reservations/${id}/cancel`, { method: 'PATCH', body: { password } })
}
