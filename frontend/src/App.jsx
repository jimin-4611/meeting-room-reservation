import { useCallback, useEffect, useState } from 'react'
import { getRooms } from './api/client.js'
import Popup from './components/Popup.jsx'
import Remote from './components/Remote.jsx'
import Toast from './components/Toast.jsx'
import { useToast } from './hooks/useToast.js'
import RoomListPage from './pages/RoomListPage.jsx'
import ReservationListPage from './pages/ReservationListPage.jsx'
import ReservationSheet from './pages/ReservationSheet.jsx'
import { formatLongDateLabel, seoulNow } from './utils/time.js'

const UPCOMING = '' // 예약 현황 날짜 필터의 '오늘 이후'

export default function App() {
  const [view, setView] = useState('rooms')
  const [rooms, setRooms] = useState({ data: [], loading: true, error: null })
  const [sheetRoom, setSheetRoom] = useState(null)
  // 예약 성공 팝업에 보여 줄 예약 응답
  const [reserved, setReserved] = useState(null)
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

  const closeSheet = useCallback(() => setSheetRoom(null), [])
  const covered = !!sheetRoom || !!reserved

  const showRoomReservations = (roomId) => {
    setReservationFilter((f) => ({ ...f, roomId, date: UPCOMING, keyword: '' }))
    navigate('reservations')
  }

  return (
    <div className="layout">
      <main className="page" inert={covered}>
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
      <aside className="remote-wrap" inert={covered}>
        <Remote view={view} onNavigate={navigate} />
      </aside>
      {sheetRoom && (
        <ReservationSheet
          room={sheetRoom}
          onClose={closeSheet}
          onReserved={(r) => {
            setSheetRoom(null)
            setReserved(r)
          }}
        />
      )}
      {reserved && (
        <Popup title="예약했어요" onClose={() => setReserved(null)}>
          <dl className="popup__details">
            <dt>회의실</dt>
            <dd>{reserved.roomName}</dd>
            <dt>날짜</dt>
            <dd>{formatLongDateLabel(reserved.date)}</dd>
            <dt>시간</dt>
            <dd>
              {reserved.startTime} ~ {reserved.endTime}
            </dd>
            <dt>예약자</dt>
            <dd>{reserved.reserverName}</dd>
          </dl>
          <p className="popup__note">예약을 취소할 때 입력한 비밀번호가 필요해요.</p>
        </Popup>
      )}
      <Toast toast={toast} />
    </div>
  )
}
