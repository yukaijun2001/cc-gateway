import * as n from 'react/jsx-runtime';
export interface GroupColor {key: string;label: string;bg: string;fg: string;dot: string}
export const groupColors = [{
        key: "slate",
        label: "石板蓝",
        bg: "var(--g-slate-bg)",
        fg: "var(--g-slate-fg)",
        dot: "#5b6b80"
    }, {
        key: "azure",
        label: "海蓝",
        bg: "var(--g-azure-bg)",
        fg: "var(--g-azure-fg)",
        dot: "#3a7ab4"
    }, {
        key: "teal",
        label: "青碧",
        bg: "var(--g-teal-bg)",
        fg: "var(--g-teal-fg)",
        dot: "#2c8f87"
    }, {
        key: "sage",
        label: "苔绿",
        bg: "var(--g-sage-bg)",
        fg: "var(--g-sage-fg)",
        dot: "#3f9d7a"
    }, {
        key: "olive",
        label: "橄榄",
        bg: "var(--g-olive-bg)",
        fg: "var(--g-olive-fg)",
        dot: "#7e8f31"
    }, {
        key: "amber",
        label: "琥珀",
        bg: "var(--g-amber-bg)",
        fg: "var(--g-amber-fg)",
        dot: "#d97706"
    }, {
        key: "rust",
        label: "赭红",
        bg: "var(--g-rust-bg)",
        fg: "var(--g-rust-fg)",
        dot: "#b85622"
    }, {
        key: "rose",
        label: "玫红",
        bg: "var(--g-rose-bg)",
        fg: "var(--g-rose-fg)",
        dot: "#c44444"
    }, {
        key: "plum",
        label: "紫梅",
        bg: "var(--g-plum-bg)",
        fg: "var(--g-plum-fg)",
        dot: "#9244a8"
    }, {
        key: "indigo",
        label: "靛蓝",
        bg: "var(--g-indigo-bg)",
        fg: "var(--g-indigo-fg)",
        dot: "#5b60b8"
    }],
    groupColorIndex: Record<string, GroupColor> = Object.fromEntries(groupColors.map(e => [e.key, e]));
export function isGroupColor(value: unknown): value is string { return typeof value === 'string' && value in groupColorIndex; }
export function groupNameColor(name: string): GroupColor {
  let hash = 0;
  for (let index = 0; index < name.length; index++) hash = hash * 31 + name.charCodeAt(index) | 0;
  return groupColors[Math.abs(hash) % groupColors.length]!;
}
export function resolveGroupColor(input: {color?: unknown; name?: string | null}): GroupColor {
  return isGroupColor(input.color) ? groupColorIndex[input.color]! : input.name && input.name.length > 0 ? groupNameColor(input.name) : groupColorIndex.slate!;
}

export function GroupBadge({
    id: e,
    name: t,
    color: r,
    pending = false
}: {id?: string | null; name?: string | null; color?: unknown; pending?: boolean}) {
    if (!e) return n.jsx("span", {
        className: "inline-flex items-center h-6 px-2.5 rounded-[8px] border border-[var(--rule)] text-[12.5px] font-medium whitespace-nowrap bg-[var(--mute-bg)] text-[var(--ink-2)]",
        children: "共享池"
    });
    // While the group catalog is still loading, never show the raw id prefix:
    // it reads like a real (wrong) group name. Unknown ids after load still
    // fall back to the prefix so deleted groups stay identifiable.
    if (t == null && pending) return n.jsx("span", {
        className: "inline-block h-6 w-14 rounded-[8px] bg-[var(--mute-bg)] animate-pulse",
        role: "status",
        "aria-label": "正在加载分组"
    });
    const s = t ?? e.slice(0, 6),
        i = resolveGroupColor({
            color: r,
            name: s
        });
    return n.jsx("span", {
        className: "inline-flex items-center h-6 px-2.5 rounded-[8px] border text-[12.5px] font-semibold whitespace-nowrap",
        style: {
            background: i.bg,
            color: i.fg,
            borderColor: `color-mix(in oklab, ${i.fg} 16%, transparent)`
        },
        title: s,
        children: s
    })
}
