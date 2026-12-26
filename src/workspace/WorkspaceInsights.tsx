import { FolderKanban, Activity, Users, History, Inbox } from 'lucide-react';
import { ActivityLogRecord, WorkspaceRecord } from '../firebase/types';
import { formatWorkspaceDate } from './ui';

type Item = { workspace: WorkspaceRecord; role: string };

export const isShared = (i: Item) =>
  i.workspace.visibility === 'shared' || i.role !== 'owner';

export const timeOf = (t: unknown): number => {
  const v = (t as { toDate?: () => Date })?.toDate?.() ?? t;
  return v ? new Date(v as string).getTime() || 0 : 0;
};

export const statusOf = (w: WorkspaceRecord) =>
  w.archived
    ? { label: 'Archived', color: '#A9C0C2' }
    : (w.runCount || 0) > 0
      ? { label: 'Simulated', color: '#A9C5A0' }
      : { label: 'Awaiting first run', color: '#E8C49A' };

const titleCls = 'font-display text-sm font-semibold text-[#F5F0E8]';

const Empty = ({ text }: { text: string }) => (
  <div className="flex flex-col items-center gap-2 py-7 text-center text-xs text-[#A9C0C2]">
    <Inbox className="h-5 w-5 text-[#E8C49A]/80" />
    <span>{text}</span>
  </div>
);

export function WorkspaceSummary({
  items,
  activity,
  onOpen,
}: {
  items: Item[];
  activity: ActivityLogRecord[];
  onOpen: (id: string) => void;
}) {
  const total = items.length;
  const shared = items.filter(isShared).length;
  const activeCount = items.filter((i) => !i.workspace.archived).length;
  const week = activity.filter((a) => Date.now() - timeOf(a.timestamp) < 7 * 864e5).length;
  const sharedPct = total ? (shared / total) * 100 : 0;
  const maxRuns = Math.max(1, ...items.map((i) => i.workspace.runCount || 0));
  const recent = [...items]
    .sort((a, b) => timeOf(b.workspace.updatedAt) - timeOf(a.workspace.updatedAt))
    .slice(0, 4);

  const cards = [
    { label: 'Total Workspaces', value: total, icon: FolderKanban, color: '#E8C49A' },
    { label: 'Active Workspaces', value: activeCount, icon: Activity, color: '#A9C5A0' },
    { label: 'Shared & Team', value: shared, icon: Users, color: '#E8B8A5' },
    { label: 'Events (7 Days)', value: week, icon: History, color: '#D9A6A0' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="mm-card p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#A9C0C2] font-medium">{label}</span>
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: `${color}1a`, color }}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="font-display text-3xl font-semibold tabular-nums text-[#F5F0E8] leading-none">
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="mm-card p-5">
          <h2 className={titleCls}>Access Mix</h2>
          {!total ? (
            <Empty text="Create a workspace to see its access mix." />
          ) : (
            <div className="mt-4 flex items-center gap-5">
              <div
                role="img"
                aria-label={`${shared} shared, ${total - shared} personal`}
                className="h-24 w-24 shrink-0 rounded-full"
                style={{
                  background: `radial-gradient(#0E353D 56%, transparent 58%), conic-gradient(#E8B8A5 ${sharedPct}%, #E8C49A 0)`,
                }}
              />
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#A9C0C2]">Personal</span>
                  <span className="font-mono-num font-semibold text-[#E8C49A]">
                    {total - shared}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#A9C0C2]">Shared</span>
                  <span className="font-mono-num font-semibold text-[#E8B8A5]">
                    {shared}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="mm-card p-5">
          <h2 className={titleCls}>Simulation Runs by Workspace</h2>
          {!total ? (
            <Empty text="Run counts appear once a workspace exists." />
          ) : (
            <div className="mt-4 max-h-36 space-y-3 overflow-y-auto pr-1">
              {items.map(({ workspace: w }) => (
                <div key={w.id} className="text-xs">
                  <div className="flex justify-between gap-2 mb-1">
                    <span className="truncate text-[#F5F0E8]">{w.name}</span>
                    <span className="font-mono-num font-semibold text-[#E8C49A]">
                      {w.runCount || 0}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[rgba(9,45,53,0.7)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#A9C5A0] to-[#E8C49A]"
                      style={{ width: `${((w.runCount || 0) / maxRuns) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mm-card p-5">
          <h2 className={titleCls}>Recently Updated</h2>
          {!total ? (
            <Empty text="Nothing updated yet." />
          ) : (
            <ul className="mt-3 divide-y divide-[rgba(160,195,190,0.14)]">
              {recent.map(({ workspace: w }) => (
                <li key={w.id}>
                  <button
                    onClick={() => onOpen(w.id)}
                    className="w-full rounded-lg px-2 py-2.5 text-left text-xs hover:bg-[rgba(31,83,88,0.45)] transition-colors cursor-pointer flex items-center justify-between gap-3"
                  >
                    <span className="truncate font-medium text-[#F5F0E8]">{w.name}</span>
                    <span className="text-[11px] font-mono-num text-[#A9C0C2] shrink-0">
                      {formatWorkspaceDate(w.updatedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function RecentActivity({
  items,
  activity,
}: {
  items: Item[];
  activity: ActivityLogRecord[];
}) {
  const rows = [...activity]
    .sort((a, b) => timeOf(b.timestamp) - timeOf(a.timestamp))
    .slice(0, 8);
  return (
    <section className="mm-card p-5">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
        <h2 className={titleCls}>Recent Activity</h2>
        <span className="text-xs text-[#A9C0C2]">Active workspace log</span>
      </div>
      {!rows.length ? (
        <Empty text="No activity recorded yet. Open a workspace and run a simulation to start the log." />
      ) : (
        <ul className="mt-3 divide-y divide-[rgba(160,195,190,0.14)]">
          {rows.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
              <span className="text-[#F5F0E8]">
                <strong className="font-semibold text-[#E8C49A]">{a.userName}</strong>{' '}
                <span className="text-[#A9C0C2]">{a.action}</span>{' '}
                {a.target && <span className="text-[#F5F0E8]">{a.target}</span>}
              </span>
              <span className="text-[#A9C0C2] font-mono-num text-[11px]">
                {items.find((i) => i.workspace.id === a.workspaceId)?.workspace.name} ·{' '}
                {formatWorkspaceDate(a.timestamp)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
