import { useEffect, useId, useRef } from 'react'

/**
 * 확인 버튼 하나짜리 알림 팝업. 화면 가운데에 뜨고 확인, Esc, 바깥 누르기로 닫는다.
 * 예약하기 창 위에 떠도 Esc가 창까지 닫지 않도록 키 이벤트를 먼저 받아 멈춘다.
 */
export default function Popup({ title, children, onClose, confirmLabel = '확인' }) {
  const titleId = useId()
  const bodyId = useId()
  const buttonRef = useRef(null)
  // 부모가 매번 새 함수를 넘겨도 포커스를 다시 옮기지 않도록 닫기 함수는 ref로 들고 있는다.
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const before = document.activeElement
    buttonRef.current?.focus()
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      closeRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      if (before instanceof HTMLElement && before.isConnected) before.focus()
    }
  }, [])

  return (
    <div className="popup-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="popup" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId}>
        <div className="popup__text">
          <h2 id={titleId} className="popup__title">
            {title}
          </h2>
          <div id={bodyId} className="popup__body">
            {children}
          </div>
        </div>
        <button ref={buttonRef} type="button" className="btn btn--primary popup__btn" onClick={onClose}>
          {confirmLabel}
        </button>
      </div>
    </div>
  )
}
