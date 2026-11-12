import { useState } from 'react';
import { ConsoleButton, ConsoleCheckbox, ConsoleRadio, ConsoleToggle } from '../components/console-buttons.tsx';
import { ConsoleBadge, ConsoleInput, ConsoleSelect, ConsoleSmallTag, ConsoleTable, ConsoleToolbar, FieldLabel, MetricGrid, SegmentedControl } from '../components/console-controls.tsx';
import { MiniBarChart, MiniLineChart } from '../components/console-mini-charts.tsx';
import { CompactStackedChart, MultiLineChart, StackedUsageChart } from '../components/console-interactive-charts.tsx';
import { ConsoleDrawer, ConsoleModal, ConsoleTooltip } from '../components/console-overlays.tsx';

export function UiKitPage() {
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);
  const [segment, setSegment] = useState('a');
  return <div className="p-8 space-y-8 max-w-4xl">
    <h1 className="font-semibold tracking-tight text-4xl">UI Kit</h1>
    <section className="space-y-3">
      <h2 className="font-semibold tracking-tight text-2xl">Buttons</h2>
      <div className="flex gap-2"><ConsoleButton>Default</ConsoleButton><ConsoleButton variant="primary">Primary</ConsoleButton><ConsoleButton variant="ghost">Ghost</ConsoleButton><ConsoleButton variant="danger">Danger</ConsoleButton><ConsoleButton disabled>Disabled</ConsoleButton></div>
    </section>
    <section className="space-y-3">
      <h2 className="font-semibold tracking-tight text-2xl">Form controls</h2>
      <div className="flex gap-4 items-center"><ConsoleCheckbox label="勾选" /><ConsoleRadio name="r" label="Radio A" /><ConsoleRadio name="r" label="Radio B" defaultChecked /><ConsoleToggle label="开关" /></div>
      <SegmentedControl<string> options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }]} value={segment} onChange={setSegment} />
      <div className="grid grid-cols-2 gap-3 max-w-lg"><FieldLabel label="Input"><ConsoleInput placeholder="hello" /></FieldLabel><FieldLabel label="Select"><ConsoleSelect defaultValue="1"><option value="1">One</option><option value="2">Two</option></ConsoleSelect></FieldLabel></div>
    </section>
    <section className="space-y-3"><h2 className="font-semibold tracking-tight text-2xl">Pill / Chip</h2><div className="flex gap-2"><ConsoleBadge tone="ok">ok</ConsoleBadge><ConsoleBadge tone="warn">warn</ConsoleBadge><ConsoleBadge tone="err">err</ConsoleBadge><ConsoleBadge tone="info">info</ConsoleBadge><ConsoleBadge tone="mute">mute</ConsoleBadge><ConsoleSmallTag>chip</ConsoleSmallTag></div></section>
    <section className="space-y-3"><h2 className="font-semibold tracking-tight text-2xl">StatGrid</h2><MetricGrid items={[{ label: '账号', value: '12' }, { label: 'QPS', value: '38.4' }, { label: '可用', value: '98.7%', tone: 'ok' }, { label: '错误', value: '0.3%', tone: 'err' }]} /></section>
    <section className="space-y-3">
      <h2 className="font-semibold tracking-tight text-2xl">Charts</h2>
      <MiniLineChart points={[1, 3, 2, 5, 4, 7, 6, 9]} />
      <MiniBarChart points={[2, 4, 6, 3, 5, 8, 7, 9]} color="var(--info)" />
      <CompactStackedChart labels={['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']} series={[{ label: 'opus', color: 'var(--ink)', values: [5, 7, 8, 6, 9, 4, 10] }, { label: 'sonnet', color: 'var(--info)', values: [3, 4, 6, 5, 7, 3, 6] }, { label: 'haiku', color: 'var(--ink-3)', values: [2, 1, 3, 2, 2, 1, 2] }]} />
      <MultiLineChart series={[{ label: 'p50', color: 'var(--chart-green)', points: [100, 110, 90, 120, 115, 108] }, { label: 'p99', color: 'var(--chart-model)', points: [220, 300, 250, 340, 400, 310] }]} />
      <div style={{ height: 220 }}><StackedUsageChart xLabels={['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']} series={[{ label: 'opus', color: 'var(--ink)', points: [5, 7, 8, 6, 9, 4, 10] }, { label: 'sonnet', color: 'var(--info)', points: [3, 4, 6, 5, 7, 3, 6] }, { label: 'haiku', color: 'var(--ink-3)', points: [2, 1, 3, 2, 2, 1, 2] }]} /></div>
    </section>
    <section className="space-y-3"><h2 className="font-semibold tracking-tight text-2xl">Overlays</h2><ConsoleButton onClick={() => setDrawer(true)}>Open Drawer</ConsoleButton><ConsoleButton onClick={() => setModal(true)}>Open Modal</ConsoleButton><ConsoleTooltip content="hello tip"><ConsoleButton variant="ghost">hover me</ConsoleButton></ConsoleTooltip><ConsoleDrawer open={drawer} title="Drawer" onClose={() => setDrawer(false)}>Drawer body.</ConsoleDrawer><ConsoleModal open={modal} title="Modal" onClose={() => setModal(false)}>Modal body.</ConsoleModal></section>
    <section className="space-y-3"><h2 className="font-semibold tracking-tight text-2xl">Table</h2><ConsoleToolbar><ConsoleInput placeholder="搜索..." /><ConsoleButton variant="primary">查询</ConsoleButton></ConsoleToolbar><div className="bg-card border border-border"><ConsoleTable rows={[{ id: 1, name: 'a', v: 10 }, { id: 2, name: 'b', v: 20 }]} columns={[{ key: 'name', header: 'Name', render: row => row.name }, { key: 'v', header: 'Value', render: row => <span className="font-mono">{row.v}</span> }]} /></div></section>
  </div>;
}
