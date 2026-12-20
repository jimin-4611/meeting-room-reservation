import { useCallback, useEffect, useState } from 'react'
import { getRooms } from './api/client.js'
import Remote from './components/Remote.jsx'
import Toast from './components/Toast.jsx'
import { useToast } from './hooks/useToast.js'
import RoomListPage from './pages/RoomListPage.jsx'
import ReservationListPage from './pages/ReservationListPage.jsx'
import ReservationSheet from './pages/ReservationSheet.jsx'
import { formatDateLabel, seoulNow } from './utils/time.js'

const UPCOMING = '' // 예약 현황 날짜 필터의 '오늘 이후'

export default function App() {
  const [view, setView] = useState('rooms')
  const [rooms, setRooms] = useState({ data: [], loading: true, error: null })
  const [sheetRoom, setSheetRoom] = useState(null)
  // 예약 현황 필터는 화면을 오가도 유지한다. 회의실 카드의 '예약현황보기'가 값을 바꿔 넣는다.
  const [reservationFilter, setReservationFilter] = useState(() => ({
    date: seoulNow().date,
    roomId: null,
    keyword: '',
  }))
  const { toast, show } = useToast()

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

  const navigate = (next) => {
    setView(next)
    window.scrollTo({ top: 0 })
  }

  // 회의실 목록과 예약 현황은 페이지 상자 안의 목록만 스크롤된다. 맨 위로는 그 목록을 올린다.
  const scrollListTop = () => {
    document.getElementById('list-scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
    // 창이 낮아 창 스크롤로 넘어간 경우에만 창도 올린다. 두 부드러운 스크롤을 함께 걸면 브라우저가 앞의 것을 멈춘다.
    if (window.scrollY > 0) window.scrollTo({ top: 0 })
  }

  const closeSheet = useCallback(() => setSheetRoom(null), [])

  const showRoomReservations = (roomId) => {
    setReservationFilter((f) => ({ ...f, roomId, date: UPCOMING, keyword: '' }))
    navigate('reservations')
  }

  return (
    <div className="layout">
      <main className="page" inert={!!sheetRoom}>
        {view === 'rooms' ? (
          <RoomListPage
            rooms={rooms}
            onRetry={loadRooms}
            onReserve={setSheetRoom}
            onShowReservations={showRoomReservations}
          />
        ) : (
          <ReservationListPage
            rooms={rooms}
            filter={reservationFilter}
            onFilterChange={setReservationFilter}
            onToast={show}
          />
        )}
      </main>
      <aside className="remote-wrap" inert={!!sheetRoom}>
        <Remote view={view} onNavigate={navigate} onTop={scrollListTop} />
      </aside>
      {sheetRoom && (
        <ReservationSheet
          room={sheetRoom}
          onClose={closeSheet}
          onReserved={(r) => {
            setSheetRoom(null)
            show(`예약했어요. ${r.roomName} · ${formatDateLabel(r.date)} ${r.startTime}~${r.endTime}`)
          }}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}
