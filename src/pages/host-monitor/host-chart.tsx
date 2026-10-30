import type { ReactNode } from 'react';
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Line } from 'recharts';
import type { HostTooltip, HostChartSeries, HostChartProps } from './host-monitor-types.ts';
export function createHostChart() {
function Uz(e:number) {
    return new Date(e).toLocaleTimeString()
}
function Lye(e:HostTooltip, t:HostChartSeries[], r:(value:number)=>ReactNode) {
    const {
        active: s,
        payload: i,
        label: a
    } = e;
    return !s || !i || i.length === 0 ? null : <div style={{
            background: "var(--surface)",
            border: "1px solid var(--rule)",
            borderRadius: 4,
            padding: "6px 8px",
            color: "var(--ink)",
            fontSize: 11,
            fontFamily: "var(--font-mono, monospace)"
        }}>{<div style={{
                color: "var(--ink-3)",
                marginBottom: 2
            }}>{Uz(Number(a))}</div>}{t.map(o => {
            const u = i.find(d => d.dataKey === o.key);
            return u ? <div style={{
                    color: o.color
                }} key={o.key}>{o.label}{": "}{r(Number(u.value))}</div> : null
        })}</div>
}
function as({
    data: e,
    seriesDefs: t,
    formatY: r,
    formatValue: s
}: HostChartProps) {
    return <ResponsiveContainer width={"100%"} height={220}>{<LineChart data={e} margin={{
                top: 8,
                right: 8,
                left: 0,
                bottom: 0
            }}>{<CartesianGrid stroke={"var(--rule)"} vertical={!1} />}{<XAxis dataKey={"t"} tickFormatter={(i:number) => Uz(i)} tick={{
                    fill: "var(--ink-3)",
                    fontSize: 10
                }} axisLine={{
                    stroke: "var(--rule)"
                }} tickLine={{
                    stroke: "var(--rule)"
                }} minTickGap={32} />}{<YAxis tickFormatter={r as (value:number)=>string} tick={{
                    fill: "var(--ink-3)",
                    fontSize: 10
                }} axisLine={{
                    stroke: "var(--rule)"
                }} tickLine={{
                    stroke: "var(--rule)"
                }} width={48} />}{<Tooltip content={i => Lye(i, t, s)} cursor={{
                    stroke: "var(--rule)"
                }} />}{t.map(i => <Line type={"monotone"} dataKey={i.key} name={i.label} stroke={i.color} strokeWidth={1.5} dot={!1} isAnimationActive={!1} key={i.key} />)}</LineChart>}</ResponsiveContainer>
}
return {HostChart:as,hostChartClock:Uz,hostChartTooltip:Lye};
}
