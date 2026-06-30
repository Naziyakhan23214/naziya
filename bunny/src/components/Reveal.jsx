import { useEffect, useRef, useState } from 'react'

// Fades + slides content in when it scrolls into view (once).
export default function Reveal({
  children,
  as: Tag = 'div',
  delay = 0,
  y = 26,
  className = '',
  ...rest
}) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? 'in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms`, '--ry': `${y}px` }}
      {...rest}
    >
      {children}
    </Tag>
  )
}
