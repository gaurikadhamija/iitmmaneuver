import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Trash2, Download, GitCompare, Search, History } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { exportSimulationRunsCSV } from '../../utils/exportReports';
import { PageHeader, EmptyPanel, formatWorkspaceDate } from '../ui';
import {
  AnimatedNumber,
  RingGauge,
  StatusChip,
  TiltCard,
  ProgressBar,
  C,
  statusHex,
} from '../visuals';
import { RunTimeline } from '../three3d/RunTimeline';
import { Clearance3D } from '../three3d/simScenes';
import { runSimulation } from '../../simulation/engine';

export function HistoryPage() {
  const {
    activeWorkspace,
    activeRole,
    runs,
    scenarios,
    loadRunIntoSim,
    deleteSimulationRun,
    logReport,
    requestConfirm,
  } = useWorkspace();
  const navigate = useNavigate();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'feasible' | 'marginal' | 'insufficient'
  >('all');
  const [sortBy, setSortBy] = useState<'newest' | 'clearance' | 'stopping'>('newest');

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id]
    );
  };

  const compared = compareIds
    .map((id) => runs.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const visibleRuns = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = runs.filter((r) => {
      const matchStatus =
        statusFilter === 'all' || r.results.combinedStatus === statusFilter;
      const matchQ =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.manoeuvreType.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
    if (sortBy === 'clearance') {
      return [...list].sort(
        (a, b) => b.results.minClearanceM - a.results.minClearanceM
      );
    }
    if (sortBy === 'stopping') {
      return [...list].sort(
        (a, b) => a.results.stoppingDistanceM - b.results.stoppingDistanceM
      );
    }
    return list;
  }, [runs, query, statusFilter, sortBy]);

  const handleExportCSV = async () => {
    if (!activeWorkspace || runs.length === 0) return;
    exportSimulationRunsCSV(runs, activeWorkspace.name);
    await logReport({
      title: `Simulation Runs Export (CSV)`,
      format: 'csv',
      scope: 'workspace',
      summary: `Exported ${runs.length} simulation run records.`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`History · ${activeWorkspace?.name || 'Workspace'}`}
        title="Simulation History"
        description="Inspect saved physics runs over time, filter by outcome, and select any two runs for side-by-side comparison."
        actions={
          runs.length > 0 && (
            <button onClick={handleExportCSV} className="mm-btn-secondary">
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )
        }
      />

      <RunTimeline runs={runs} selected={compareIds} onSelect={toggleCompare} />

      {compared.length === 2 && (
        <section className="mm-card-solid border-[rgba(232,196,154,0.45)] p-5 md:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-[#F5F0E8] inline-flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-[#E8C49A]" />
              <span>Side-by-Side Comparison</span>
            </h2>
            <button onClick={() => setCompareIds([])} className="mm-btn-ghost text-xs">
              Clear selection
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {compared.map((r, i) => {
              const o = compared[1 - i];
              const best = r.results.minClearanceM >= o.results.minClearanceM;
              return (
                <div
                  key={r.id}
                  className="mm-surface-inset p-4 space-y-3"
                  style={best ? { borderColor: `${C.green}88` } : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-sm font-semibold text-[#F5F0E8] truncate">
                      {r.name}
                    </div>
                    {best && (
                      <span className="text-[11px] font-medium text-[#A9C5A0]">
                        Higher clearance
                      </span>
                    )}
                  </div>
                  <div className="mm-viewport-frame">
                    <Clearance3D
                      output={runSimulation(r.inputParameters)}
                      className="h-44"
                    />
                  </div>
                  <div className="flex items-center justify-around pt-1">
                    <RingGauge
                      value={r.results.monteCarloFeasibleRate}
                      size={80}
                      color={statusHex(r.results.combinedStatus)}
                      sub="feasible"
                    />
                    <div className="space-y-2 text-xs font-mono-num">
                      <div>
                        <span className="text-[#A9C0C2] font-sans">Stops in </span>
                        <span className="text-[#E8C49A]">
                          {r.results.stoppingDistanceM.toFixed(1)} m
                        </span>
                      </div>
                      <div>
                        <span className="text-[#A9C0C2] font-sans">Clearance </span>
                        <span className="text-[#F5F0E8]">
                          {r.results.minClearanceM.toFixed(2)} m
                        </span>
                      </div>
                      <StatusChip status={r.results.combinedStatus} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="space-y-2.5 pt-1">
            {[
              {
                l: 'Stopping distance (m)',
                a: compared[0].results.stoppingDistanceM,
                b: compared[1].results.stoppingDistanceM,
                lower: true,
              },
              {
                l: 'Minimum clearance (m)',
                a: compared[0].results.minClearanceM,
                b: compared[1].results.minClearanceM,
                lower: false,
              },
              {
                l: 'Feasible trials (%)',
                a: compared[0].results.monteCarloFeasibleRate,
                b: compared[1].results.monteCarloFeasibleRate,
                lower: false,
              },
            ].map((m) => {
              const mx = Math.max(Math.abs(m.a), Math.abs(m.b), 0.01);
              const aWin = m.lower ? m.a <= m.b : m.a >= m.b;
              return (
                <div
                  key={m.l}
                  className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-[11px] font-mono-num"
                >
                  <div className="flex items-center gap-2 justify-end">
                    <span style={{ color: aWin ? C.green : C.copper }}>
                      {m.a.toFixed(1)}
                    </span>
                    <div className="w-full max-w-[160px]">
                      <ProgressBar
                        value={(Math.abs(m.a) / mx) * 100}
                        color={aWin ? C.green : C.copper}
                      />
                    </div>
                  </div>
                  <span className="font-sans text-[#A9C0C2] text-center min-w-[130px]">
                    {m.l}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-full max-w-[160px]">
                      <ProgressBar
                        value={(Math.abs(m.b) / mx) * 100}
                        color={!aWin ? C.green : C.copper}
                      />
                    </div>
                    <span style={{ color: !aWin ? C.green : C.copper }}>
                      {m.b.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="text-[11px] text-[#A9C0C2] text-center font-mono-num pt-1">
              BTN / STN: {compared[0].results.btn} / {compared[0].results.stn} vs{' '}
              {compared[1].results.btn} / {compared[1].results.stn}
            </div>
          </div>
        </section>
      )}

      {runs.length === 0 ? (
        <EmptyPanel
          title="No simulation history recorded"
          description="Open the Simulation page and save a run to build a reproducible audit trail."
          icon={<History className="w-5 h-5" />}
          action={
            <button
              onClick={() => navigate('/workspace/simulation')}
              className="mm-btn-primary"
            >
              Open Simulation
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Summary Rings */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {(['feasible', 'marginal', 'insufficient'] as const).map((st) => {
              const n = runs.filter((r) => r.results.combinedStatus === st).length;
              const lbl =
                st === 'feasible'
                  ? 'Feasible'
                  : st === 'marginal'
                    ? 'Marginal'
                    : 'Insufficient';
              return (
                <div key={st} className="mm-card p-4 flex items-center gap-3.5">
                  <RingGauge
                    value={(n / runs.length) * 100}
                    size={58}
                    stroke={6}
                    color={statusHex(st)}
                    suffix="%"
                    decimals={0}
                  />
                  <div>
                    <div className="font-mono-num text-xl font-medium text-[#F5F0E8]">
                      <AnimatedNumber value={n} />
                    </div>
                    <div
                      className="text-xs font-medium"
                      style={{ color: statusHex(st) }}
                    >
                      {lbl}
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="mm-card p-4 flex flex-col justify-center">
              <div className="text-xs text-[#A9C0C2]">Total Runs</div>
              <div className="font-mono-num text-2xl font-medium text-[#F5F0E8] mt-0.5">
                <AnimatedNumber value={runs.length} />
              </div>
              <div className="text-[11px] text-[#A9C0C2]">Tick any two to compare</div>
            </div>
          </div>

          {/* Search, Outcome Filter & Sort Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[rgba(160,195,190,0.20)] bg-[rgba(9,45,53,0.58)] p-1">
              {(['all', 'feasible', 'marginal', 'insufficient'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[rgba(232,196,154,0.18)] text-[#E8C49A]'
                      : 'text-[#A9C0C2] hover:text-[#F5F0E8]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A9C0C2]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search runs..."
                  className="mm-input pl-9 py-2 text-xs"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'newest' | 'clearance' | 'stopping')
                }
                aria-label="Sort runs"
                className="mm-input sm:w-44 py-2 text-xs"
              >
                <option value="newest">Sort: Newest</option>
                <option value="clearance">Sort: Best Clearance</option>
                <option value="stopping">Sort: Shortest Stop</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleRuns.map((r) => {
              const scn = scenarios.find((s) => s.id === r.scenarioId);
              const selected = compareIds.includes(r.id);
              const color = statusHex(r.results.combinedStatus);
              return (
                <TiltCard
                  key={r.id}
                  max={3}
                  className={`mm-card mm-rise p-5 space-y-4 ${
                    selected ? 'border-[rgba(232,196,154,0.6)]' : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <RingGauge
                      value={r.results.monteCarloFeasibleRate}
                      size={64}
                      stroke={6}
                      color={color}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-display font-semibold text-sm text-[#F5F0E8] truncate">
                        {r.name}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#A9C0C2]">
                        {formatWorkspaceDate(r.createdAt)} ·{' '}
                        <span className="capitalize">{r.manoeuvreType}</span>
                      </div>
                      <div className="text-[11px] text-[#E8C49A]/85 truncate">
                        {scn?.name || 'Custom inputs'}
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] text-[#A9C0C2] cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleCompare(r.id)}
                        aria-label={`Compare ${r.name}`}
                      />
                      Compare
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center mm-surface-inset p-2.5">
                    <div>
                      <div className="font-mono-num text-sm text-[#E8C49A]">
                        {r.results.stoppingDistanceM.toFixed(1)} m
                      </div>
                      <div className="text-[10px] text-[#A9C0C2]">Stops in</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-sm text-[#F5F0E8]">
                        {r.results.minClearanceM.toFixed(2)} m
                      </div>
                      <div className="text-[10px] text-[#A9C0C2]">Clearance</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-sm text-[#A9C0C2]">
                        {r.results.btn} / {r.results.stn}
                      </div>
                      <div className="text-[10px] text-[#A9C0C2]">BTN / STN</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <StatusChip status={r.results.combinedStatus} />
                    <span className="text-[11px] font-mono-num text-[#A9C0C2]">
                      {r.inputParameters.riderSpeedKmh} km/h · μ {r.inputParameters.friction}
                    </span>
                    <div className="ml-auto flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          loadRunIntoSim(r);
                          navigate('/workspace/simulation');
                        }}
                        className="mm-btn-secondary py-1.5 px-2.5 text-[11px]"
                        title="Reopen in Simulation"
                      >
                        <Play className="w-3 h-3 text-[#E8C49A]" />
                        <span>Reopen</span>
                      </button>
                      {canEdit && (
                        <button
                          onClick={() =>
                            requestConfirm({
                              title: `Delete "${r.name}"?`,
                              description: 'This permanently deletes the run from history.',
                              confirmLabel: 'Delete Run',
                              danger: true,
                              onConfirm: () => deleteSimulationRun(r.id),
                            })
                          }
                          className="mm-btn-icon p-1.5 hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                          title="Delete run"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
