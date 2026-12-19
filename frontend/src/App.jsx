import { useCallback, useEffect, useState } from 'react'
import { getRooms } from './api/client.js'
import RoomListPage from './pages/RoomListPage.jsx'

export default function App() {
  const [rooms, setRooms] = useState({ data: [], loading: true, error: null })

  const loadRooms = useCallback(async () => {
    setRooms((r) => ({ ...r, loading: true, error: null }))
    try {
      setRooms({ data: await getRooms(), loading: false, error: null })
    } catch (e) {
      setRooms({ data: [], loading: false, error: e.message })
    }
  }, [])

  useEffect(() => {
    // 마운트 시 회의실 목록을 한 번 받아 온다. 상태 갱신은 응답 뒤 비동기로 일어난다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRooms()
  }, [loadRooms])

  return (
    <div className="layout">
      <main className="page">
        <RoomListPage rooms={rooms} onRetry={loadRooms} onReserve={() => {}} onShowReservations={() => {}} />
      </main>
    </div>
  )
}
