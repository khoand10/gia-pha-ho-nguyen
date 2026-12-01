import { ArrowUpToLine, FileText, Target } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { descendantIds, type FamilyGraph } from '../../utils/genealogy'
import {
  CENTER,
  MAX_RINGS,
  R_CENTER,
  VIEW,
  arcPath,
  buildFan,
  centerForSelection,
  fanAncestors,
  fanParent,
  fanRoots,
  labelFor,
  polar,
  ringInner,
  ringWidthFor,
  ringOuter,
  sectorPath,
  type FanSlice,
} from './fanModel'
import { chiColor, describeMember, matchesFilter, isFilterActive, type TreeFilter } from './treeModel'
import { useReducedMotion } from './useMediaQuery'

interface FanViewProps {
  graph: FamilyGraph
  chiColors: ReadonlyMap<string, string>
  chiOptions: string[]
  filter: TreeFilter
  selectedId: number | null
  onOpen: (id: number) => void
}

const VIRTUAL_LABEL = 'Dòng họ'
/** Cỡ chữ mục tiêu trên màn hình (px); đổi sang đơn vị viewBox theo kích thước thật. */
const TARGET_FONT_PX = 12
const MIN_FONT_PX = 9

const actionClass =
  'inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[15px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 lg:h-10'

/** Kích thước (px) cạnh vuông lớn nhất vừa khung, để suy ra cỡ chữ theo viewBox. */
function useFitSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(600)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setSize(Math.max(1, Math.min(el.clientWidth, el.clientHeight)))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

/** Chế độ "Quạt": sunburst hậu duệ. Tâm = một người (hoặc "Dòng họ"), mỗi vòng một đời, bề rộng lát theo số hậu duệ. */
export function FanView({ graph, chiColors, chiOptions, filter, selectedId, onOpen }: FanViewProps) {
  const reducedMotion = useReducedMotion()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [boxRef, boxSize] = useFitSize()
  const groupRef = useRef<SVGGElement>(null)
  const pointerType = useRef('mouse')
  // Lát vừa chạm lần đầu (cảm ứng). Dùng ref thay vì state `preview` vì focus khi chạm cũng đặt preview trước click.
  const touchArmed = useRef<number | null>(null)

  const roots = useMemo(() => fanRoots(graph), [graph])
  const defaultCenter = roots.length === 1 ? roots[0] : null
  const [chosen, setChosen] = useState<number | null | undefined>(undefined)
  const requested = chosen === undefined ? defaultCenter : chosen
  const centerId = requested !== null && !graph.byId.has(requested) ? defaultCenter : requested
  const [preview, setPreview] = useState<number | null>(null)

  const slices = useMemo(() => buildFan(graph, centerId), [graph, centerId])

  // Chọn người ngoài vùng đang xem (tìm kiếm, hồ sơ) thì đổi tâm để người đó hiện ra.
  const [seenSelected, setSeenSelected] = useState(selectedId)
  if (selectedId !== seenSelected) {
    setSeenSelected(selectedId)
    if (selectedId !== null) {
      const next = centerForSelection(graph, slices, centerId, selectedId)
      if (next !== undefined) setChosen(next)
    }
  }

  // Chuyển cảnh nhẹ khi đổi tâm (bỏ qua lần vẽ đầu và khi người dùng giảm chuyển động).
  const lastCenter = useRef(centerId)
  useEffect(() => {
    if (lastCenter.current === centerId) return
    lastCenter.current = centerId
    if (reducedMotion) return
    groupRef.current?.animate(
      [
        { opacity: 0, transform: 'scale(0.94)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 450, easing: 'ease-in-out' },
    )
  }, [centerId, reducedMotion])

  const recenter = (id: number | null) => {
    setChosen(id)
    setPreview(null)
  }

  const ringW = ringWidthFor(slices)
  const scale = boxSize / VIEW
  const font = Math.max(TARGET_FONT_PX, MIN_FONT_PX) / scale
  const filterActive = isFilterActive(filter)
  const subjectId = preview ?? centerId
  const subject = subjectId !== null ? graph.byId.get(subjectId) : undefined
  const descendantCount = useMemo(() => (subjectId !== null ? descendantIds(graph, subjectId).size : 0), [graph, subjectId])
  const hasUnassigned = useMemo(() => graph.ordered.some((m) => m.chi === null), [graph])
  const parentOfCenter = centerId !== null ? fanParent(graph, centerId) : null
  const upTarget: number | null | undefined =
    centerId === null ? undefined : parentOfCenter !== null ? parentOfCenter : roots.length > 1 ? null : undefined

  const crumbs: { id: number | null; label: string }[] = [
    ...(roots.length > 1 ? [{ id: null, label: VIRTUAL_LABEL }] : []),
    ...(centerId !== null ? [...fanAncestors(graph, centerId), centerId] : []).map((id) => ({ id, label: graph.byId.get(id)!.ho_ten })),
  ]

  const sliceLabel = (s: FanSlice) => {
    const m = graph.byId.get(s.id)!
    return `${m.ho_ten}, ${describeMember(m).replace(' · ', ', ')}`
  }

  const onSliceClick = (id: number) => {
    // Chuột: bấm là làm tâm. Cảm ứng: chạm lần đầu để xem thông tin, chạm lần nữa để làm tâm.
    if (pointerType.current === 'touch' && touchArmed.current !== id) {
      touchArmed.current = id
      setPreview(id)
    } else {
      touchArmed.current = null
      recenter(id)
    }
  }
  const onSliceKey = (e: KeyboardEvent, id: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      recenter(id)
    }
  }

  const previewSlice = preview !== null ? slices.find((s) => s.id === preview) : undefined
  const selectedSlice = selectedId !== null ? slices.find((s) => s.id === selectedId) : undefined
  const tip = previewSlice
    ? (() => {
        const mid = (previewSlice.start + previewSlice.end) / 2
        const [x, y] = polar((ringInner(previewSlice.depth, ringW) + ringOuter(previewSlice.depth, ringW)) / 2, mid)
        return { left: Math.min(85, Math.max(15, x / 10)), top: y / 10, member: graph.byId.get(previewSlice.id)! }
      })()
    : null

  const centerMember = centerId !== null ? graph.byId.get(centerId) : undefined

  return (
    <div className="flex h-full min-h-0 flex-col bg-bg">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface px-3 py-2 lg:px-6">
        <nav aria-label="Đường tổ tiên" className="min-w-0 flex-1">
          <ol className="flex flex-wrap items-center gap-x-1 text-sm">
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1
              return (
                <li key={c.id ?? 'root'} className="flex items-center gap-1">
                  {i > 0 && (
                    <span aria-hidden="true" className="text-fg-muted">
                      ›
                    </span>
                  )}
                  {last ? (
                    <span aria-current="page" translate="no" className="px-1 py-2 font-semibold">
                      {c.label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => recenter(c.id)}
                      translate="no"
                      className="min-h-11 cursor-pointer rounded-md px-1.5 text-primary underline-offset-2 hover:underline lg:min-h-9"
                    >
                      {c.label}
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
        <button
          type="button"
          disabled={upTarget === undefined}
          onClick={() => upTarget !== undefined && recenter(upTarget)}
          className={`${actionClass} border border-border-strong bg-surface hover:bg-surface-muted`}
        >
          <ArrowUpToLine className="size-4" aria-hidden="true" />
          Lên một đời
        </button>
      </div>

      <div ref={boxRef} style={{ containerType: 'size' }} className="relative min-h-0 flex-1">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative" style={{ width: 'min(100cqw, 100cqh)', aspectRatio: '1' }}>
            <svg
              viewBox={`0 0 ${VIEW} ${VIEW}`}
              role="group"
              aria-label={`Quạt hậu duệ, tâm là ${centerMember ? centerMember.ho_ten : VIRTUAL_LABEL}, tối đa ${MAX_RINGS} đời`}
              className="size-full select-none"
              onPointerDown={(e) => {
                pointerType.current = e.pointerType
              }}
            >
              <rect width={VIEW} height={VIEW} fill="transparent" onClick={() => {
                  touchArmed.current = null
                  setPreview(null)
                }} />
              <g ref={groupRef} style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}>
                {slices.map((s) => {
                  const m = graph.byId.get(s.id)!
                  const dim = filterActive && !matchesFilter(m, filter)
                  const color = chiColor(chiColors, m.chi)
                  const r0 = ringInner(s.depth, ringW)
                  const r1 = ringOuter(s.depth, ringW)
                  const label = labelFor(s, m.ho_ten, font, ringW)
                  const mid = (s.start + s.end) / 2
                  const rMid = (r0 + r1) / 2
                  const lower = Math.cos(mid) < 0
                  const pathId = `${uid}-${s.id}`
                  return (
                    <g
                      key={s.id}
                      role="button"
                      tabIndex={0}
                      aria-label={sliceLabel(s)}
                      opacity={dim ? 0.2 : 1}
                      className="cursor-pointer outline-none"
                      onClick={() => onSliceClick(s.id)}
                      onKeyDown={(e) => onSliceKey(e, s.id)}
                      onFocus={() => setPreview(s.id)}
                      onBlur={() => setPreview((p) => (p === s.id ? null : p))}
                      onPointerEnter={(e) => e.pointerType === 'mouse' && setPreview(s.id)}
                      onPointerLeave={(e) => e.pointerType === 'mouse' && setPreview((p) => (p === s.id ? null : p))}
                    >
                      <path d={sectorPath(r0, r1, s.start, s.end)} fill="var(--color-surface)" />
                      <path
                        d={sectorPath(r0, r1, s.start, s.end)}
                        fill={color}
                        fillOpacity={0.3}
                        stroke="var(--color-surface)"
                        strokeWidth={1.5}
                      />
                      {s.hasMore && (
                        <path d={sectorPath(r1 + 2, r1 + 8, s.start, s.end)} fill={color} fillOpacity={0.55} aria-hidden="true" />
                      )}
                      {label?.mode === 'arc' && (
                        <>
                          <path
                            id={pathId}
                            fill="none"
                            d={
                              lower
                                ? arcPath(rMid + font * 0.35, s.end, s.start, 0)
                                : arcPath(rMid - font * 0.35, s.start, s.end, 1)
                            }
                          />
                          <text fontSize={font} textAnchor="middle" className="pointer-events-none fill-fg font-sans">
                            <textPath href={`#${pathId}`} startOffset="50%">
                              {label.text}
                            </textPath>
                          </text>
                        </>
                      )}
                      {label?.mode === 'radial' && (
                        <text
                          fontSize={font}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="pointer-events-none fill-fg font-sans"
                          transform={`translate(${polar(rMid, mid).join(' ')}) rotate(${((mid * 180) / Math.PI + (mid < Math.PI ? -90 : 90)).toFixed(2)})`}
                        >
                          {label.text}
                        </text>
                      )}
                    </g>
                  )
                })}
                {selectedSlice && (
                  <path
                    d={sectorPath(ringInner(selectedSlice.depth, ringW), ringOuter(selectedSlice.depth, ringW), selectedSlice.start, selectedSlice.end)}
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeWidth={3}
                    pointerEvents="none"
                  />
                )}
                {previewSlice && (
                  <path
                    d={sectorPath(ringInner(previewSlice.depth, ringW), ringOuter(previewSlice.depth, ringW), previewSlice.start, previewSlice.end)}
                    fill="none"
                    stroke="var(--color-fg)"
                    strokeWidth={3}
                    pointerEvents="none"
                  />
                )}
              </g>

              {/* Tâm */}
              <g
                role={centerMember ? 'button' : undefined}
                tabIndex={centerMember ? 0 : undefined}
                aria-label={centerMember ? `${centerMember.ho_ten}, tâm quạt. Mở hồ sơ` : undefined}
                className={centerMember ? 'cursor-pointer outline-none' : undefined}
                onClick={() => centerMember && onOpen(centerMember.id)}
                onKeyDown={(e) => {
                  if (centerMember && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    onOpen(centerMember.id)
                  }
                }}
              >
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={R_CENTER - 2}
                  fill={centerMember ? chiColor(chiColors, centerMember.chi) : 'var(--color-primary)'}
                  fillOpacity={0.9}
                  stroke="var(--color-surface)"
                  strokeWidth={3}
                />
                <CenterText name={centerMember?.ho_ten ?? VIRTUAL_LABEL} sub={centerMember ? `Đời ${centerMember.doi}` : `${roots.length} người gốc`} font={font} />
              </g>
            </svg>

            {tip && (
              <div
                role="tooltip"
                aria-hidden="true"
                style={{ left: `${tip.left}%`, top: `${tip.top}%` }}
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[115%] rounded-md bg-fg px-2.5 py-1.5 text-center text-sm whitespace-nowrap text-surface shadow-md"
              >
                <span className="block font-semibold">{tip.member.ho_ten}</span>
                <span className="block text-xs opacity-90">{describeMember(tip.member)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-border bg-surface px-3 py-2 lg:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="min-w-0 flex-1" aria-live="polite">
            {subject ? (
              <p className="text-[15px]">
                <span translate="no" className="font-semibold">
                  {subject.ho_ten}
                </span>
                <span className="text-fg-muted">
                  {' '}
                  · {describeMember(subject)} · {descendantCount > 0 ? `${descendantCount} hậu duệ` : 'chưa có hậu duệ trong dữ liệu'}
                </span>
              </p>
            ) : (
              <p className="text-[15px] text-fg-muted">
                {VIRTUAL_LABEL}: {roots.length} người gốc. Bấm một lát để xem nhánh đó.
              </p>
            )}
          </div>
          {subject && (
            <div className="flex shrink-0 gap-2">
              {subject.id !== centerId && (
                <button type="button" onClick={() => recenter(subject.id)} className={`${actionClass} border border-border-strong bg-surface hover:bg-surface-muted`}>
                  <Target className="size-4" aria-hidden="true" />
                  Làm tâm
                </button>
              )}
              <button type="button" onClick={() => onOpen(subject.id)} className={`${actionClass} text-primary hover:bg-primary-soft`}>
                <FileText className="size-4" aria-hidden="true" />
                Mở hồ sơ
              </button>
            </div>
          )}
        </div>
        <ul aria-label="Chú giải màu chi" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted">
          {chiOptions.map((chi) => (
            <li key={chi} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: chiColor(chiColors, chi) }} />
              {chi}
            </li>
          ))}
          {hasUnassigned && (
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: chiColor(chiColors, null) }} />
              Chưa xác định chi
            </li>
          )}
          <li className="w-full sm:ml-auto sm:w-auto">Hiện tối đa {MAX_RINGS} đời từ tâm; bấm lát để xem sâu hơn.</li>
        </ul>
      </div>
    </div>
  )
}

/** Chữ trong tâm: tên rút gọn (2 từ cuối, hoặc từ cuối nếu quá rộng) và dòng phụ. */
function CenterText({ name, sub, font }: { name: string; sub: string; font: number }) {
  const words = name.trim().split(/\s+/)
  const maxChars = (2 * (R_CENTER - 12)) / (font * 0.58)
  const short = name.length <= maxChars ? name : words.slice(-2).join(' ').length <= maxChars ? words.slice(-2).join(' ') : (words.at(-1) ?? name)
  return (
    <text textAnchor="middle" fontSize={font} className="pointer-events-none fill-on-primary font-sans font-semibold">
      <tspan x={CENTER} y={CENTER - font * 0.2}>
        {short}
      </tspan>
      <tspan x={CENTER} dy={font * 1.3} fontWeight={400} fontSize={font * 0.9}>
        {sub}
      </tspan>
    </text>
  )
}
