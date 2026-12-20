import { useEffect, useRef, useState } from 'react'

/**
 * 한 줄로 두고 넘치면 가로로 스크롤하는 줄. 스크롤바는 숨기고, 넘친 쪽 끝을 흐리게 해서 더 있다는 것을 보여 준다.
 * 마우스 휠은 세로 움직임을 가로로 옮긴다. 끝에 닿으면 휠을 막지 않아 페이지가 그대로 스크롤된다.
 */
export default function ScrollRow({ className = '', children, ...rest }) {
  const ref = useRef(null)
  const [more, setMore] = useState({ left: false, right: false })

  useEffect(() => {
    const el = ref.current
    const update = () => {
      const left = el.scrollLeft > 0
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
    }
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      const max = el.scrollWidth - el.clientWidth
      const canMove = e.deltaY > 0 ? el.scrollLeft < max - 1 : el.scrollLeft > 0
      if (!canMove) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    update()
    const resize = new ResizeObserver(update)
    resize.observe(el)
    for (const child of el.children) resize.observe(child)
    el.addEventListener('scroll', update, { passive: true })
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      resize.disconnect()
      el.removeEventListener('scroll', update)
      el.removeEventListener('wheel', onWheel)
    }
  }, [children])

  const cls = ['scroll-row', className]
  if (more.left) cls.push('scroll-row--more-left')
  if (more.right) cls.push('scroll-row--more-right')

  return (
    <div ref={ref} className={cls.filter(Boolean).join(' ')} {...rest}>
      {children}
    </div>
  )
}
