import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { FamilyData, ThanhVien } from "../../types/family";
import { buildFamilyGraph } from "../../utils/genealogy";
import { matchesName, normalizeForSearch } from "../../utils/search";
import { Sheet } from "../layout/Sheet";
import {
  buildChiColors,
  CHI_NONE,
  chiColor,
  describeMember,
  distinctChi,
  distinctDoi,
  formatYears,
  matchesFilter,
} from "../family-tree/treeModel";
import {
  groupLetter,
  parentLine,
  sortMembers,
  type MemberSort,
} from "./memberModel";

/** Tô nền phần khớp từ khóa (so khớp không dấu, hiển thị nguyên văn). Render bằng text, không HTML. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const words = normalizeForSearch(query).split(" ").filter(Boolean);
  if (words.length === 0) return <>{text}</>;
  // NFD + bỏ dấu có thể đổi độ dài; chỉ tô khi chuỗi chuẩn hóa từng ký tự giữ nguyên độ dài.
  const chars = [...text.normalize("NFC")];
  const norm = chars.map((c) => normalizeForSearch(c) || c.toLowerCase());
  const flat = norm.join("");
  if (norm.some((n) => n.length !== 1)) return <>{text}</>;
  const marked = new Array<boolean>(chars.length).fill(false);
  for (const w of words) {
    for (let i = flat.indexOf(w); i !== -1; i = flat.indexOf(w, i + 1))
      marked.fill(true, i, i + w.length);
  }
  const parts: { s: string; on: boolean }[] = [];
  chars.forEach((c, i) => {
    const last = parts.at(-1);
    if (last && last.on === marked[i]) last.s += c;
    else parts.push({ s: c, on: marked[i] });
  });
  return (
    <>
      {parts.map((p, i) =>
        p.on ? (
          <mark
            key={i}
            className="rounded-sm bg-primary-soft px-0.5 text-inherit"
          >
            {p.s}
          </mark>
        ) : (
          <span key={i}>{p.s}</span>
        ),
      )}
    </>
  );
}

const chipClass = (active: boolean) =>
  `inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[15px] font-medium transition-colors duration-150 lg:min-h-9 ${
    active
      ? "border-primary bg-primary text-on-primary"
      : "border-border-strong bg-surface text-fg hover:bg-surface-muted"
  }`;

interface ChipGroupProps {
  label: string;
  options: { value: string; label: string }[];
  value: string | null;
  onChange: (v: string | null) => void;
}

function ChipGroup({ label, options, value, onChange }: ChipGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="mr-1 text-sm font-medium text-fg-muted">{label}</span>
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className={chipClass(value === null)}
      >
        Tất cả
      </button>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(value === o.value ? null : o.value)}
          className={chipClass(value === o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function MemberItem({
  m,
  parent,
  query,
  color,
}: {
  m: ThanhVien;
  parent: string | null;
  query: string;
  color: string;
}) {
  const years = formatYears(m);
  return (
    <li>
      <Link
        to={`/thanh-vien/${m.id}`}
        className="flex min-h-14 flex-col gap-0.5 rounded-lg border border-border bg-surface px-4 py-3 shadow-xs transition-colors duration-150 hover:bg-surface-muted"
      >
        <span className="text-base font-semibold wrap-break-word">
          <Highlighted text={m.ho_ten} query={query} />
        </span>
        <span className="flex flex-wrap items-center gap-x-2 text-[15px] text-fg-muted">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span>{describeMember(m)}</span>
          {years && <span className="tabular-nums">· {years}</span>}
        </span>
        {parent && (
          <span className="text-[15px] text-fg-muted wrap-break-word">
            {parent}
          </span>
        )}
      </Link>
    </li>
  );
}

export function MemberDirectory({ data }: { data: FamilyData }) {
  const [params, setParams] = useSearchParams();
  const graph = useMemo(() => buildFamilyGraph(data), [data]);
  const chiColors = useMemo(() => buildChiColors(data.members), [data.members]);
  const doiOptions = useMemo(
    () =>
      distinctDoi(data.members).map((d) => ({
        value: String(d),
        label: `Đời ${d}`,
      })),
    [data.members],
  );
  const chiOptions = useMemo(() => {
    const list = distinctChi(data.members).map((c) => ({ value: c, label: c }));
    return data.members.some((m) => m.chi === null)
      ? [...list, { value: CHI_NONE, label: "Chưa xác định chi" }]
      : list;
  }, [data.members]);

  const urlQuery = params.get("q") ?? "";
  const doiParam = params.get("doi");
  const doi =
    doiParam !== null && Number.isInteger(Number(doiParam))
      ? Number(doiParam)
      : null;
  const chi = params.get("chi");
  const sort: MemberSort = params.get("sort") === "doi" ? "doi" : "name";

  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState(urlQuery);
  // Debounce 150ms: ô nhập cập nhật ngay, danh sách + URL cập nhật sau.
  const [query, setQuery] = useState(urlQuery);
  useEffect(() => {
    const t = setTimeout(() => setQuery(input), 150);
    return () => clearTimeout(t);
  }, [input]);
  useEffect(() => {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (query.trim()) next.set("q", query);
        else next.delete("q");
        return next;
      },
      { replace: true },
    );
  }, [query, setParams]);

  const setParam = (key: string, value: string | null) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const results = useMemo(() => {
    const filter = { doi, chi };
    const filtered = data.members.filter(
      (m) =>
        (!query.trim() || matchesName(m.ho_ten, query)) &&
        matchesFilter(m, filter),
    );
    return sortMembers(filtered, sort);
  }, [data.members, query, doi, chi, sort]);

  // Nhóm A–Z chỉ khi sắp theo tên; theo đời thì nhóm theo "Đời n".
  const groups = useMemo(() => {
    const out: { key: string; title: string; items: ThanhVien[] }[] = [];
    for (const m of results) {
      const key = sort === "name" ? groupLetter(m.ho_ten) : String(m.doi);
      const last = out.at(-1);
      if (last && last.key === key) last.items.push(m);
      else
        out.push({
          key,
          title: sort === "name" ? key : `Đời ${key}`,
          items: [m],
        });
    }
    return out;
  }, [results, sort]);

  const activeCount = (doi !== null ? 1 : 0) + (chi !== null ? 1 : 0);
  const hasFilter = query.trim() !== "" || doi !== null || chi !== null;
  const clearAll = () => {
    setInput("");
    setQuery("");
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8 lg:py-12">
      <h1 className="text-[28px] leading-tight font-semibold md:text-[32px]">
        Thành viên
      </h1>
      <div aria-hidden="true" className="mt-3 h-px w-12 bg-accent-line" />

      <div className="mt-6 space-y-4">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-fg-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Tìm thành viên theo tên"
              placeholder="Tìm theo tên, có thể gõ không dấu…"
              autoComplete="off"
              className="h-12 w-full rounded-lg border border-border-strong bg-surface pr-4 pl-12 text-base text-fg placeholder:text-fg-muted"
            />
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border-strong bg-surface px-3 text-[15px] font-medium transition-colors duration-150 hover:bg-surface-muted lg:hidden"
          >
            <SlidersHorizontal className="size-5" aria-hidden="true" />
            Bộ lọc
            {activeCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-on-primary">
                <span className="sr-only">đang áp dụng </span>
                {activeCount}
              </span>
            )}
          </button>
        </div>
        <div className="hidden space-y-4 lg:block">
          <ChipGroup
            label="Đời"
            options={doiOptions}
            value={doi === null ? null : String(doi)}
            onChange={(v) => setParam("doi", v)}
          />
          <ChipGroup
            label="Chi"
            options={chiOptions}
            value={chi}
            onChange={(v) => setParam("chi", v)}
          />
          <div
            role="group"
            aria-label="Sắp xếp"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="mr-1 text-sm font-medium text-fg-muted">
              Sắp xếp
            </span>
            <button
              type="button"
              aria-pressed={sort === "name"}
              onClick={() => setParam("sort", null)}
              className={chipClass(sort === "name")}
            >
              Theo tên
            </button>
            <button
              type="button"
              aria-pressed={sort === "doi"}
              onClick={() => setParam("sort", "doi")}
              className={chipClass(sort === "doi")}
            >
              Theo đời
            </button>
          </div>
        </div>
      </div>

      <p role="status" className="mt-6 text-[15px] text-fg-muted">
        {results.length} / {data.members.length} thành viên
      </p>

      {results.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border bg-surface p-8 text-center">
          <p className="text-lg font-medium wrap-break-word">
            {query.trim()
              ? `Không tìm thấy thành viên nào khớp "${query.trim()}"`
              : "Không có thành viên nào khớp bộ lọc"}
          </p>
          <p className="mt-2 text-fg-muted">
            Thử gõ không dấu hoặc bỏ bớt bộ lọc.
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={clearAll}
              className="mt-4 inline-flex h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-4 text-[15px] font-medium transition-colors duration-150 hover:bg-surface-muted"
            >
              <X className="size-4" aria-hidden="true" />
              Xóa tìm kiếm và bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2">
          {groups.map((g) => (
            <section key={g.key} aria-label={g.title}>
              <h2 className="sticky top-14 z-10 border-b border-border bg-bg px-1 py-2 font-sans text-base font-semibold text-primary md:top-16">
                {g.title}
              </h2>
              <ul className="grid gap-2 py-3 md:grid-cols-2 lg:grid-cols-3">
                {g.items.map((m) => (
                  <MemberItem
                    key={m.id}
                    m={m}
                    parent={parentLine(graph, m)}
                    query={query}
                    color={chiColor(chiColors, m.chi)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Bộ lọc"
      >
        <div className="space-y-4">
          <ChipGroup
            label="Đời"
            options={doiOptions}
            value={doi === null ? null : String(doi)}
            onChange={(v) => setParam("doi", v)}
          />
          <ChipGroup
            label="Chi"
            options={chiOptions}
            value={chi}
            onChange={(v) => setParam("chi", v)}
          />
          <div
            role="group"
            aria-label="Sắp xếp"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="mr-1 text-sm font-medium text-fg-muted">
              Sắp xếp
            </span>
            <button
              type="button"
              aria-pressed={sort === "name"}
              onClick={() => setParam("sort", null)}
              className={chipClass(sort === "name")}
            >
              Theo tên
            </button>
            <button
              type="button"
              aria-pressed={sort === "doi"}
              onClick={() => setParam("sort", "doi")}
              className={chipClass(sort === "doi")}
            >
              Theo đời
            </button>
          </div>
        </div>
        <div className="mt-6 space-y-3 border-t border-border pt-4">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() =>
                // Một lần setParams: hai lần liên tiếp sẽ ghi đè nhau (cùng đọc params của lần render này).
                setParams(
                  (p) => {
                    const next = new URLSearchParams(p);
                    next.delete("doi");
                    next.delete("chi");
                    return next;
                  },
                  { replace: true },
                )
              }
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface px-4 text-[15px] font-medium transition-colors duration-150 hover:bg-surface-muted"
            >
              Xóa bộ lọc
            </button>
          )}
          <button
            type="button"
            onClick={() => setSheetOpen(false)}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-md bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-hover"
          >
            Xong
          </button>
        </div>
      </Sheet>
    </div>
  );
}
