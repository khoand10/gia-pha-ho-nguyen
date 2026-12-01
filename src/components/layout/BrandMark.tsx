// Dấu nhận diện: vòng hoa văn đỏ son (cùng hình với public/favicon.svg).
export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={`text-primary ${className}`}>
      <circle cx="16" cy="16" r="15" fill="currentColor" />
      <circle cx="16" cy="16" r="11" stroke="var(--color-on-primary)" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="6.5" stroke="var(--color-on-primary)" strokeWidth="1.5" />
      <path
        d="M16 11.5 17.3 14.7 20.5 16 17.3 17.3 16 20.5 14.7 17.3 11.5 16 14.7 14.7Z"
        fill="var(--color-on-primary)"
      />
    </svg>
  )
}
