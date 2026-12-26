import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Plus,
  Play,
  FlaskConical,
  FileDown,
  FolderKanban,
  FileCode2,
  History as HistoryIcon,
  ShieldCheck,
} from 'lucide-react';
import { runSimulation } from '../../simulation/engine';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  PageHeader,
  EmptyPanel,
  formatWorkspaceDate,
  projectStatusColor,
  projectStatusLabel,
} from '../ui';
import {
  AnimatedNumber,
  RingGauge,
  Sparkline,
  StatusChip,
  TiltCard,
  C,
  statusHex,
} from '../visuals';
import { StoppingSim3D } from '../three3d/simScenes';
import { HeroRoad3D, Outcomes3D } from '../three3d/siteScenes';

export function OverviewPage() {
  const { user, profile } = useAuth();
  const {
    isDemo,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    projects,
    scenarios,
    runs,
    experiments,
    activity,
    loading,
    loadRunIntoSim,
    setActiveProjectId,
    simParams,
    activeScenarioMeta,
  } = useWorkspace();
  const live = useMemo(() => runSimulation(simParams), [simParams]);
  const navigate = useNavigate();

  const greetingName = isDemo
    ? 'Demo Engineer'
    : profile?.displayName?.split(' ')[0] ||
      user?.displayName?.split(' ')[0] ||
      'Engineer';

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="Overview"
          title={`Welcome back, ${greetingName}`}
          description="Select or create a workspace to begin organizing road-safety studies, scenarios, and simulations."
        />
        <EmptyPanel
          title={loading ? 'Loading workspaces...' : 'No active workspace yet'}
          description="Create your first engineering workspace to manage projects, road scenarios, simulations, and intervention comparisons."
          icon={<FolderKanban className="w-5 h-5" />}
          action={
            <button
              onClick={() => navigate('/workspace/workspaces')}
              className="mm-btn-primary px-5 py-2.5"
            >
              <Plus className="w-4 h-4" />
              <span>Go to My Workspaces</span>
            </button>
          }
        />
      </div>
    );
  }

  const latestRun = runs[0] || null;
  const statusCounts = (['feasible', 'marginal', 'insufficient'] as const).map((st) => ({
    st,
    n: runs.filter((r) => r.results.combinedStatus === st).length,
  }));
  const chartRuns = runs
    .slice(0, 8)
    .reverse()
    .map((r, i) => ({
      name: r.name.length > 12 ? `${r.name.slice(0, 11)}…` : r.name || `Run ${i + 1}`,
      clearance: Number(r.results.minClearanceM.toFixed(2)),
      status: r.results.combinedStatus,
    }));

  const kpis = [
    {
      label: 'Total Projects',
      value: projects.length,
      to: '/workspace/projects',
      Icon: FolderKanban,
      accent: '#E8C49A',
      spark: [] as number[],
      hint: `${projects.filter((p) => p.status === 'analysis_complete').length} completed`,
    },
    {
      label: 'Total Scenarios',
      value: scenarios.length,
      to: '/workspace/scenarios',
      Icon: FileCode2,
      accent: '#E8B8A5',
      spark: [] as number[],
      hint: 'Saved configurations',
    },
    {
      label: 'Simulation Runs',
      value: runs.length,
      to: '/workspace/history',
      Icon: HistoryIcon,
      accent: '#A9C5A0',
      spark: runs.slice(0, 10).reverse().map((r) => r.results.stoppingDistanceM),
      hint: latestRun
        ? `Latest stop ${latestRun.results.stoppingDistanceM.toFixed(1)} m`
        : 'Ready to run',
    },
    {
      label: 'Intervention Studies',
      value: experiments.length,
      to: '/workspace/interventions',
      Icon: FlaskConical,
      accent: '#D9A6A0',
      spark: [] as number[],
      hint: 'Counterfactual checks',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner with preserved 3D Road Visualization */}
      <section className="relative overflow-hidden rounded-[22px] border border-[rgba(160,195,190,0.26)] bg-[#0A2F37] shadow-[0_24px_56px_-24px_rgba(2,14,18,0.85)]">
        <div className="absolute inset-0">
          <HeroRoad3D
            className="w-full h-full"
            riskTone={live.combined.status}
            fallbackParams={simParams}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#07242B] via-[#092D35]/88 to-[#092D35]/28 pointer-events-none" />
        <div className="relative z-10 p-6 md:p-9 lg:p-10 min-h-[296px] flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <div className="text-xs font-medium text-[#E8C49A]">
              {isDemo ? 'Demo Workspace' : 'Engineering Workspace'} · {activeWorkspace.category || 'Road-Safety Study'}
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-3xl md:text-[38px] font-semibold text-[#F5F0E8] tracking-[-0.025em] leading-[1.08] text-balance">
                Welcome back, {greetingName}
              </h1>
              <p className="text-sm text-[#F5F0E8]/85 font-medium">
                {activeWorkspace.name}
              </p>
              {activeWorkspace.description && (
                <p className="text-xs md:text-sm text-[#A9C0C2] max-w-lg leading-relaxed">
                  {activeWorkspace.description}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => navigate('/workspace/simulation')}
                className="mm-btn-primary px-5 py-2.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Simulation</span>
              </button>
              <button
                onClick={() => navigate('/workspace/projects')}
                className="mm-btn-secondary"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Project</span>
              </button>
              <button
                onClick={() => navigate('/workspace/scenarios')}
                className="mm-btn-secondary"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Scenario</span>
              </button>
              {workspaces.length > 1 && (
                <select
                  value={activeWorkspace.id}
                  onChange={(e) => selectWorkspace(e.target.value)}
                  aria-label="Switch workspace"
                  className="bg-[rgba(9,45,53,0.82)] border border-[rgba(160,195,190,0.26)] rounded-xl px-3 py-2 text-xs text-[#F5F0E8] focus:outline-none focus:border-[#E8C49A]"
                >
                  {workspaces.map(({ workspace: ws }) => (
                    <option key={ws.id} value={ws.id} className="bg-[#0D333B]">
                      {ws.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Translucent Engineering Overlay Summary */}
          <div className="rounded-2xl bg-[rgba(9,45,53,0.74)] border border-[rgba(160,195,190,0.26)] p-4 sm:p-5 space-y-3 min-w-[260px] lg:max-w-[300px] backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-medium text-[#A9C0C2] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#E8C49A]" />
                {latestRun ? 'Latest saved run' : 'Current encounter'}
              </span>
              <StatusChip
                status={latestRun ? latestRun.results.combinedStatus : live.combined.status}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[rgba(160,195,190,0.16)]">
              <div>
                <div className="text-[11px] text-[#A9C0C2]">Min Clearance</div>
                <div className="font-mono-num text-lg font-medium text-[#F5F0E8]">
                  {(latestRun ? latestRun.results.minClearanceM : live.combined.minClearanceM).toFixed(2)} m
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#A9C0C2]">Stopping Dist</div>
                <div className="font-mono-num text-lg font-medium text-[#E8C49A]">
                  {(latestRun ? latestRun.results.stoppingDistanceM : live.requiredStopDistM).toFixed(1)} m
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, to, Icon, accent, spark, hint }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            aria-label={`Open ${label}`}
            className="group mm-card text-left p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(232,196,154,0.45)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#A9C0C2] group-hover:text-[#F5F0E8] transition-colors">
                {label}
              </span>
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `${accent}1a`, color: accent }}
              >
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="font-display text-[2.25rem] font-semibold tabular-nums text-[#F5F0E8] leading-none tracking-[-0.02em]">
                  <AnimatedNumber value={value} />
                </div>
                <div className="mt-1.5 text-[11px] text-[#A9C0C2]">{hint}</div>
              </div>
              {spark.length > 1 && (
                <Sparkline data={spark} width={68} height={28} color={accent} />
              )}
            </div>
          </button>
        ))}
      </section>

      {/* Central Simulation Overview + Run Outcomes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 mm-card-solid p-5 md:p-6 space-y-4">
          <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
                Stopping Margin Preview
              </h2>
              <p className="text-xs text-[#A9C0C2] mt-0.5">
                {activeScenarioMeta?.name || 'Current simulation inputs'} ·{' '}
                {simParams.riderSpeedKmh} km/h · μ {simParams.friction.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => navigate('/workspace/simulation')}
              className="mm-btn-secondary py-2 px-3.5 text-xs"
            >
              <span>Open Simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mm-viewport-frame">
            <StoppingSim3D output={live} className="h-[320px] sm:h-[390px]" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {[
              { label: 'Reaction Distance', value: live.reactionDistM, suffix: ' m', decimals: 1, color: C.amber },
              { label: 'Braking Distance', value: live.brakingDistM, suffix: ' m', decimals: 1, color: C.copper },
              { label: 'Total Stopping', value: live.requiredStopDistM, suffix: ' m', decimals: 1, color: C.champagne },
              { label: 'Combined Clearance', value: live.combined.minClearanceM, suffix: ' m', decimals: 2, color: statusHex(live.combined.status) },
            ].map((m) => (
              <div key={m.label} className="mm-surface-inset px-3.5 py-3">
                <div className="text-[11px] text-[#A9C0C2]">{m.label}</div>
                <div
                  className="font-mono-num text-lg font-medium mt-0.5"
                  style={{ color: m.color }}
                >
                  <AnimatedNumber value={m.value} decimals={m.decimals} suffix={m.suffix} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 mm-card-solid p-5 md:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Run Outcomes
            </h2>
            <span className="text-xs font-mono-num text-[#A9C0C2]">
              {runs.length} total
            </span>
          </div>
          {runs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-2 text-xs text-[#A9C0C2]">
              <p>No simulation runs saved yet.</p>
              <button
                onClick={() => navigate('/workspace/simulation')}
                className="mm-btn-secondary mt-2"
              >
                Run first simulation
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {statusCounts.map(({ st, n }) => {
                  const lbl =
                    st === 'feasible' ? 'Feasible' : st === 'marginal' ? 'Marginal' : 'Insufficient';
                  return (
                    <div key={st} className="flex flex-col items-center gap-1.5">
                      <RingGauge
                        value={(n / runs.length) * 100}
                        size={68}
                        stroke={6}
                        color={statusHex(st)}
                        suffix="%"
                      />
                      <span
                        className="text-[11px] font-medium text-center"
                        style={{ color: statusHex(st) }}
                      >
                        {lbl} · {n}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mm-viewport-frame">
                <Outcomes3D data={chartRuns} className="h-48" />
              </div>
              <p className="text-[11px] text-[#A9C0C2]">
                Minimum clearance across your latest saved simulation runs.
              </p>
            </>
          )}
        </section>
      </div>

      {/* Quick Action Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'New Project', desc: 'Organize a corridor study', to: '/workspace/projects', Icon: Plus },
          { label: 'New Scenario', desc: 'Capture road conditions', to: '/workspace/scenarios', Icon: FileCode2 },
          { label: 'Compare Interventions', desc: 'Test road-design fixes', to: '/workspace/interventions', Icon: FlaskConical },
          { label: 'Generate Report', desc: 'Export PDF or CSV briefs', to: '/workspace/reports', Icon: FileDown },
        ].map(({ label, desc, to, Icon }) => (
          <TiltCard
            as="button"
            key={label}
            onClick={() => navigate(to)}
            max={4}
            className="mm-card p-4 flex items-center gap-3.5 cursor-pointer text-left"
          >
            <span className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center bg-[rgba(232,196,154,0.12)] border border-[rgba(232,196,154,0.24)] text-[#E8C49A]">
              <Icon className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-[#F5F0E8] truncate">{label}</span>
              <span className="block text-[11px] text-[#A9C0C2] truncate">{desc}</span>
            </span>
          </TiltCard>
        ))}
      </section>

      {/* Projects, Runs & Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <section className="mm-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(160,195,190,0.16)] flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-[#F5F0E8]">
                Recent Projects
              </h2>
              <button
                onClick={() => navigate('/workspace/projects')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#E8C49A] hover:text-[#F5F0E8] cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {projects.length === 0 ? (
              <div className="p-6 text-xs text-[#A9C0C2]">No projects recorded yet.</div>
            ) : (
              <div className="divide-y divide-[rgba(160,195,190,0.12)]">
                {projects.slice(0, 5).map((p) => {
                  const scnCount = scenarios.filter((s) => s.projectId === p.id).length;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setActiveProjectId(p.id);
                        navigate('/workspace/scenarios');
                      }}
                      className="w-full text-left px-5 py-3.5 hover:bg-[rgba(31,83,88,0.34)] transition-colors flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-display text-sm font-semibold text-[#F5F0E8] truncate">
                          {p.title}
                        </div>
                        <div className="text-xs text-[#A9C0C2]">
                          {p.location || p.category || 'Urban Corridor'} · {scnCount} scenario{scnCount === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-xs font-medium ${projectStatusColor(p.status)}`}>
                          {projectStatusLabel(p.status)}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#A9C0C2]">
                          {formatWorkspaceDate(p.updatedAt)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="mm-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(160,195,190,0.16)] flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-[#F5F0E8]">
                Latest Simulation Runs
              </h2>
              <button
                onClick={() => navigate('/workspace/history')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#E8C49A] hover:text-[#F5F0E8] cursor-pointer"
              >
                <span>Open History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {runs.length === 0 ? (
              <div className="p-6 text-xs text-[#A9C0C2]">No simulation runs saved yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[#A9C0C2] border-b border-[rgba(160,195,190,0.12)]">
                      <th className="py-2.5 px-5 font-medium">Run</th>
                      <th className="py-2.5 px-3 font-medium text-right hidden sm:table-cell">Stop Dist</th>
                      <th className="py-2.5 px-3 font-medium text-right hidden sm:table-cell">Clearance</th>
                      <th className="py-2.5 px-3 font-medium text-right">Feasible</th>
                      <th className="py-2.5 px-5 font-medium text-right">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(160,195,190,0.10)]">
                    {runs.slice(0, 6).map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => {
                          loadRunIntoSim(r);
                          navigate('/workspace/simulation');
                        }}
                        className="hover:bg-[rgba(31,83,88,0.34)] transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-5">
                          <div className="font-medium text-[#F5F0E8] truncate max-w-[240px]">
                            {r.name}
                          </div>
                          <div className="text-[11px] capitalize text-[#A9C0C2]">
                            {r.manoeuvreType}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-[#E8C49A] hidden sm:table-cell">
                          {r.results.stoppingDistanceM.toFixed(1)} m
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-[#F5F0E8] hidden sm:table-cell">
                          {r.results.minClearanceM.toFixed(2)} m
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-[#A9C0C2]">
                          {r.results.monteCarloFeasibleRate}%
                        </td>
                        <td className="py-3 px-5 text-right">
                          <StatusChip status={r.results.combinedStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4 mm-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(160,195,190,0.16)]">
            <h2 className="font-display text-sm font-semibold text-[#F5F0E8]">
              Recent Activity
            </h2>
          </div>
          {activity.length === 0 ? (
            <div className="p-6 text-xs text-[#A9C0C2]">No recorded activity yet.</div>
          ) : (
            <ol className="px-5 py-4 divide-y divide-[rgba(160,195,190,0.12)]">
              {activity.slice(0, 8).map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0 text-xs space-y-0.5">
                  <div className="text-[#F5F0E8] font-medium">{item.action}</div>
                  {item.target && (
                    <div className="text-[#E8C49A]/90 truncate">{item.target}</div>
                  )}
                  <div className="text-[11px] text-[#A9C0C2] font-mono-num">
                    {item.userName} · {formatWorkspaceDate(item.timestamp)}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
