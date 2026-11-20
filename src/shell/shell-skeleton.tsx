import claudeLogo from '../assets/claude-logo.png';
import { Skeleton, SkeletonRegion, SkeletonText } from '../components/skeleton.tsx';
import { useSidebarCollapse } from './side-rail.tsx';

/**
 * Shown while the session is being resolved. It has the same frame as
 * ConsoleLayout (mobile top bar, sidebar at its remembered width, rounded main
 * panel), so the real console appears in place instead of replacing a centred
 * "Loading…".
 */
export function ConsoleShellSkeleton() {
  const { collapsed } = useSidebarCollapse();
  const item = (index: number) => <div key={index} className={`flex items-center gap-2.5 h-9 px-2.5 my-px ${collapsed ? 'w-10' : ''}`}><Skeleton className="w-[17px] h-[17px] rounded-[5px] shrink-0" />{!collapsed && <span className="text-[14px] flex-1"><SkeletonText width={`${4 + (index * 3) % 4}em`} /></span>}</div>;
  return <SkeletonRegion label="正在进入控制台" className="flex h-screen overflow-hidden bg-[var(--canvas)]">
    <div className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center gap-3 px-4 h-14 bg-[var(--card)] border-b border-[var(--rule)]">
      <span className="w-9 h-9 -ml-1" />
      <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--ink)]"><img src={claudeLogo} alt="" width={28} height={28} className="w-7 h-7 shrink-0 object-contain" />Claude Gateway</span>
      <Skeleton className="ml-auto w-10 h-10 rounded-full" />
    </div>
    <aside className={`max-md:hidden relative ${collapsed ? 'w-[72px]' : 'w-[248px]'} flex flex-col shrink-0`}>
      <div className="px-4 pt-5 pb-3"><div className={`flex items-center gap-3 ${collapsed ? 'px-0.5' : 'px-1'}`}>
        <img src={claudeLogo} alt="" width={36} height={36} className="w-9 h-9 shrink-0 object-contain shadow-[var(--shadow-sm)]" />
        {!collapsed && <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold tracking-tight leading-tight whitespace-nowrap text-[var(--ink)]">Claude Gateway</div><div className="text-[12.5px] mt-0.5"><SkeletonText width="5.5em" /></div></div>}
      </div></div>
      <nav className={`flex-1 overflow-hidden ${collapsed ? 'px-4' : 'px-3'} pb-4`}>
        {[5, 3, 4].map((count, section) => <div key={section} className="mb-1">
          {collapsed ? <div className={`mx-auto ${section ? 'my-3' : 'mt-2 mb-3'} h-px w-6 bg-[var(--rule)]`} /> : <div className="px-3 pt-4 pb-1.5 text-[12px]"><SkeletonText width="2.5em" /></div>}
          {Array.from({ length: count }, (_, index) => item(section * 7 + index))}
        </div>)}
      </nav>
    </aside>
    <main className="min-w-0 flex-1 overflow-hidden bg-[var(--background)] pt-14 md:pt-0 md:my-2 md:mr-2 md:rounded-[20px] md:border md:border-[var(--rule)] md:shadow-[var(--shadow-sm)]">
      <div className="hidden md:flex h-14 items-center justify-end px-4"><Skeleton className="w-10 h-10 rounded-full" /></div>
      <div className="p-4 sm:p-8 md:pt-2"><PageSkeleton /></div>
    </main>
  </SkeletonRegion>;
}

/** Generic page body (title, metric row, content block) shown while a page's code loads. */
export function PageSkeleton() {
  return <SkeletonRegion label="正在加载页面" className="max-w-[1200px] mx-auto space-y-6">
    <header><h1 className="text-[26px] font-semibold tracking-tight"><SkeletonText width="4em" /></h1><p className="text-[14px] mt-1"><SkeletonText width="14em" /></p></header>
    <div className="grid gap-3 grid-cols-2 md:grid-cols-4">{[0, 1, 2, 3].map(index => <div key={index} className="bg-[var(--surface)] border border-[var(--rule)] rounded-2xl shadow-[var(--shadow-xs)] px-4 py-3.5 sm:px-5 sm:py-4"><div className="text-[13.5px]"><SkeletonText width="4em" /></div><div className="text-[24px] sm:text-[28px] leading-tight mt-1"><SkeletonText width="3em" /></div></div>)}</div>
    <Skeleton className="h-[260px] rounded-2xl" />
  </SkeletonRegion>;
}
