// Họa tiết trang trí lấy cảm hứng từ mặt trống đồng: vòng đồng tâm, ngôi sao 12 cánh, vành vạch.
// Chỉ để trang trí (aria-hidden); màu lấy từ currentColor, độ mờ do nơi dùng quyết định.

const STAR_POINTS = Array.from({ length: 24 }, (_, i) => {
  const r = i % 2 === 0 ? 40 : 16
  const a = (Math.PI / 12) * i - Math.PI / 2
  return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`
}).join(' ')

const TICKS = Array.from({ length: 72 }, (_, i) => {
  const a = (Math.PI / 36) * i
  return { x1: 62 * Math.cos(a), y1: 62 * Math.sin(a), x2: 70 * Math.cos(a), y2: 70 * Math.sin(a) }
})

const RINGS = [98, 90, 78, 70, 62, 50, 44]

export function DrumPattern({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true" className={className}>
      {RINGS.map((r) => (
        <circle key={r} r={r} strokeWidth="0.6" />
      ))}
      {TICKS.map((t, i) => (
        <line key={i} {...t} strokeWidth="0.5" />
      ))}
      <polygon points={STAR_POINTS} strokeWidth="0.6" />
      <circle r="6" strokeWidth="0.6" />
    </svg>
  )
}
