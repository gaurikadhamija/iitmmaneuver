import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { Save, Box, RotateCcw } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  GRAVITY,
  buildStoppingCurveData,
  runSimulation,
} from '../../simulation/engine';
import { ManeuverMode, PedestrianBehavior } from '../../simulation/types';
import { SCENARIOS } from '../../data/scenarios';
import { PageHeader, WS_COLORS } from '../ui';
import {
  RingGauge,
  StatusChip,
  TiltCard,
  ProgressBar,
  C,
  statusHex,
} from '../visuals';
import {
  StoppingSim3D,
  Trajectory3D,
  MonteCarlo3D,
  RiskSurface3D,
  Clearance3D,
} from '../three3d/simScenes';

export function SimulationPage() {
  const {
    activeWorkspace,
    activeRole,
    projects,
    scenarios,
    simParams,
    setSimParams,
    simMode,
    setSimMode,
    activeScenarioMeta,
    setActiveScenarioMeta,
    recordSimulationRun,
    createScenario,
  } = useWorkspace();
  const navigate = useNavigate();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';
  const [runName, setRunName] = useState('');
  const [projectId, setProjectId] = useState(
    activeScenarioMeta?.projectId || projects[0]?.id || ''
  );
  const [saveScnName, setSaveScnName] = useState('');
  const [showSaveScn, setShowSaveScn] = useState(false);

  // Live ManeuverMargin physics solver (preserved untouched)
  const output = useMemo(() => runSimulation(simParams), [simParams]);
  const stoppingCurve = useMemo(
    () =>
      buildStoppingCurveData(
        output.effectiveParams.friction,
        output.effectiveParams.reactionTimeS
      ),
    [output.effectiveParams.friction, output.effectiveParams.reactionTimeS]
  );

  // Live friction-circle vector trace from combined maneuver trajectory
  const muG = output.effectiveParams.friction * GRAVITY;
  const circlePoints = useMemo(() => {
    const pts = output.combined.points;
    const step = Math.max(1, Math.floor(pts.length / 52));
    return pts
      .filter((_, i) => i % step === 0)
      .map((p) => ({
        nx: p.ax / Math.max(0.1, muG),
        ny: p.ay / Math.max(0.1, muG),
      }));
  }, [output.combined.points, muG]);

  const handleLoadSaved = (id: string) => {
    const saved = scenarios.find((s) => s.id === id);
    if (saved) {
      setSimParams({ ...saved.configuration.params });
      setActiveScenarioMeta({
        id: saved.id,
        name: saved.name,
        projectId: saved.projectId,
      });
      setProjectId(saved.projectId || '');
      return;
    }
    const builtIn = SCENARIOS.find((s) => s.id === id);
    if (builtIn) {
      setSimParams({ ...builtIn.params });
      setSimMode(builtIn.defaultMode);
      setActiveScenarioMeta({ name: builtIn.title });
    }
  };

  const handleRecordRun = async () => {
    if (!activeWorkspace) return;
    const finalName =
      runName.trim() ||
      `${activeScenarioMeta?.name || 'Scenario'} (${simParams.riderSpeedKmh} km/h)`;
    await recordSimulationRun({
      name: finalName,
      projectId: projectId || activeScenarioMeta?.projectId || undefined,
      scenarioId: activeScenarioMeta?.id,
      manoeuvreType: simMode,
      params: simParams,
      output,
    });
    setRunName('');
  };

  const handleSaveAsScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveScnName.trim()) return;
    const created = await createScenario({
      name: saveScnName,
      projectId: projectId || undefined,
      params: simParams,
    });
    if (created) {
      setActiveScenarioMeta({
        id: created.id,
        name: created.name,
        projectId: created.projectId,
      });
      setSaveScnName('');
      setShowSaveScn(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Simulation · Live Physics Control Centre"
        title="Manoeuvre Feasibility Chamber"
        description="Configure approach speed, surface friction, sightline geometry, and pedestrian motion. Every readout and 3D scene updates from the live physics solver."
        actions={
          <>
            <button
              onClick={() => navigate('/?view=simulation')}
              className="mm-btn-secondary"
            >
              <Box className="w-3.5 h-3.5 text-[#E8C49A]" />
              <span>Open in 3D Stage</span>
            </button>
            <button
              onClick={() => {
                setSimParams({ ...SCENARIOS[0].params });
                setActiveScenarioMeta({ name: SCENARIOS[0].title });
              }}
              className="mm-btn-ghost"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 1. Simulation Configuration Panel */}
        <aside className="lg:col-span-4 mm-card-solid p-5 space-y-5 lg:sticky lg:top-20">
          <div className="space-y-1.5">
            <label
              htmlFor="sim-load-scn"
              className="block text-xs font-medium text-[#A9C0C2]"
            >
              Load saved scenario or preset
            </label>
            <select
              id="sim-load-scn"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleLoadSaved(e.target.value);
              }}
              className="mm-input py-2 text-xs"
            >
              <option value="">
                Active: {activeScenarioMeta?.name || 'Custom Parameters'}
              </option>
              {scenarios.length > 0 && (
                <optgroup label="Workspace Saved Scenarios">
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Standard Reference Presets">
                {SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.index} — {s.title}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#A9C0C2]">Simulation mode</div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[rgba(9,45,53,0.65)] border border-[rgba(160,195,190,0.20)] p-1">
              {(['all', 'braking', 'steering', 'combined'] as ManeuverMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setSimMode(m)}
                  className={`py-1.5 rounded-lg text-[11px] font-medium capitalize transition cursor-pointer ${
                    simMode === m
                      ? 'bg-[rgba(232,196,154,0.20)] text-[#E8C49A]'
                      : 'text-[#A9C0C2] hover:text-[#F5F0E8]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-[rgba(160,195,190,0.16)]">
            <div className="text-xs font-semibold text-[#F5F0E8]">
              Encounter Parameters
            </div>
            <SimSlider
              label="Approach speed"
              unit="km/h"
              min={15}
              max={75}
              step={1}
              value={simParams.riderSpeedKmh}
              onChange={(v) => setSimParams((p) => ({ ...p, riderSpeedKmh: v }))}
            />
            <SimSlider
              label="Pedestrian speed"
              unit="m/s"
              min={0.6}
              max={3.2}
              step={0.1}
              value={simParams.pedSpeedMs}
              onChange={(v) => setSimParams((p) => ({ ...p, pedSpeedMs: v }))}
            />
            <SimSlider
              label="Reaction time"
              unit="s"
              min={0.4}
              max={1.8}
              step={0.05}
              value={simParams.reactionTimeS}
              onChange={(v) => setSimParams((p) => ({ ...p, reactionTimeS: v }))}
            />
            <SimSlider
              label="Tyre-road friction (μ)"
              unit=""
              min={0.25}
              max={0.9}
              step={0.02}
              value={simParams.friction}
              onChange={(v) => setSimParams((p) => ({ ...p, friction: v }))}
            />
            <SimSlider
              label="Visibility range"
              unit="m"
              min={8}
              max={50}
              step={1}
              value={simParams.visibilityM}
              onChange={(v) => setSimParams((p) => ({ ...p, visibilityM: v }))}
            />
            <SimSlider
              label="Lateral escape space"
              unit="m"
              min={1.0}
              max={3.6}
              step={0.1}
              value={simParams.lateralSpaceM}
              onChange={(v) => setSimParams((p) => ({ ...p, lateralSpaceM: v }))}
            />

            <div className="space-y-2 pt-1">
              <div className="text-xs font-medium text-[#A9C0C2]">
                Pedestrian behaviour
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['steady', 'hesitate', 'dash', 'reverse'] as PedestrianBehavior[]).map(
                  (b) => (
                    <button
                      key={b}
                      onClick={() => setSimParams((p) => ({ ...p, pedBehavior: b }))}
                      className={`py-2 rounded-xl text-xs font-medium capitalize border transition cursor-pointer ${
                        simParams.pedBehavior === b
                          ? 'bg-[rgba(232,196,154,0.18)] text-[#E8C49A] border-[rgba(232,196,154,0.5)]'
                          : 'bg-[rgba(9,45,53,0.45)] border-[rgba(160,195,190,0.18)] text-[#A9C0C2] hover:text-[#F5F0E8]'
                      }`}
                    >
                      {b}
                    </button>
                  )
                )}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#F5F0E8] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={simParams.hasParkedVehicle}
                onChange={(e) =>
                  setSimParams((p) => ({ ...p, hasParkedVehicle: e.target.checked }))
                }
              />
              <span>Parked vehicle sightline obstruction</span>
            </label>
          </div>

          {/* Persist Results / Scenario */}
          {canEdit && activeWorkspace && (
            <div className="pt-4 border-t border-[rgba(160,195,190,0.16)] space-y-3">
              <div className="text-xs font-semibold text-[#F5F0E8]">
                Record &amp; Save
              </div>
              <input
                type="text"
                value={runName}
                onChange={(e) => setRunName(e.target.value)}
                placeholder="Run label (optional)"
                className="mm-input py-2 text-xs"
              />
              {projects.length > 0 && (
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="mm-input py-2 text-xs"
                >
                  <option value="">No project linked</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}
              <button onClick={handleRecordRun} className="mm-btn-primary w-full py-2.5">
                <Save className="w-3.5 h-3.5" />
                <span>Record Simulation Run</span>
              </button>

              {!showSaveScn ? (
                <button
                  onClick={() => setShowSaveScn(true)}
                  className="mm-btn-secondary w-full py-2"
                >
                  Save Inputs as Scenario
                </button>
              ) : (
                <form onSubmit={handleSaveAsScenario} className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={saveScnName}
                    onChange={(e) => setSaveScnName(e.target.value)}
                    placeholder="Scenario name..."
                    className="mm-input py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="mm-btn-primary flex-1 py-2">
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSaveScn(false)}
                      className="mm-btn-secondary px-3 py-2"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </aside>

        {/* 2. Prominent 3D Viewport + 3. Analytical Results */}
        <div className="lg:col-span-8 space-y-6">
          {/* Primary 3D Simulation Viewport */}
          <section className="mm-card-solid p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
                  Live 3D Encounter Viewport
                </h2>
                <p className="text-xs text-[#A9C0C2] mt-0.5">
                  {activeScenarioMeta?.name || 'Custom Parameters'} · {simParams.riderSpeedKmh} km/h · {simParams.pedBehavior} crossing
                </p>
              </div>
              <StatusChip status={output.combined.status} />
            </div>
            <div className="mm-viewport-frame">
              <StoppingSim3D output={output} className="h-[360px] sm:h-[430px]" />
            </div>
          </section>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <MetricCard
              label="Stopping Distance"
              value={`${output.requiredStopDistM.toFixed(1)} m`}
              sub={`${output.reactionDistM.toFixed(1)} react + ${output.brakingDistM.toFixed(1)} brake`}
            />
            <MetricCard
              label="Manoeuvre Margin"
              value={`${output.maneuverMarginM >= 0 ? '+' : ''}${output.maneuverMarginM.toFixed(1)} m`}
              sub={output.maneuverMarginM >= 0 ? 'Spare longitudinal buffer' : 'Distance deficit'}
              tone={output.maneuverMarginM >= 0 ? 'text-[#A9C5A0]' : 'text-[#D9A6A0]'}
            />
            <MetricCard
              label="Sight Distance"
              value={`${output.sightline.sightDistanceM.toFixed(1)} m`}
              sub={
                output.sightline.occluded
                  ? `Occluded (+${output.sightline.occlusionDelayS.toFixed(2)}s)`
                  : 'Clear line of sight'
              }
            />
            <MetricCard
              label="Monte Carlo Feasible"
              value={`${output.monteCarlo.feasibleRate}%`}
              sub={`p5 clearance ${output.monteCarlo.p5ClearanceM.toFixed(2)} m`}
              tone={
                output.monteCarlo.feasibleRate >= 70
                  ? 'text-[#A9C5A0]'
                  : output.monteCarlo.feasibleRate >= 40
                    ? 'text-[#E8C49A]'
                    : 'text-[#D9A6A0]'
              }
            />
          </div>

          {/* Braking / Steering / Combined Matrix */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
                Manoeuvre Comparison
              </h2>
              <span className="text-xs text-[#A9C0C2]">
                Optimal: <span className="capitalize text-[#E8C49A] font-medium">{output.bestMode}</span>
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[output.braking, output.steering, output.combined].map((m) => {
                const best = m.id === output.bestMode;
                return (
                  <TiltCard
                    key={m.id}
                    className={`mm-card p-5 space-y-3.5 ${
                      best ? 'border-[rgba(169,197,160,0.48)]' : ''
                    }`}
                    max={3}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-sm font-semibold text-[#F5F0E8]">
                        {m.label}
                      </div>
                      {best && (
                        <span className="text-[11px] font-medium text-[#A9C5A0]">
                          Best option
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3.5">
                      <RingGauge
                        value={Math.max(0, m.minClearanceM)}
                        max={Math.max(
                          3,
                          output.braking.minClearanceM,
                          output.steering.minClearanceM,
                          output.combined.minClearanceM
                        )}
                        size={68}
                        stroke={6}
                        color={statusHex(m.status)}
                        suffix=" m"
                        decimals={1}
                      />
                      <div className="space-y-1.5">
                        <StatusChip status={m.status} />
                        <div className="text-[11px] text-[#A9C0C2]">
                          Minimum clearance
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2 text-[11px] font-mono-num">
                      <div className="flex justify-between text-[#A9C0C2]">
                        <span className="font-sans">Grip utilization</span>
                        <span className="text-[#F5F0E8]">
                          {Math.round(m.peakFrictionUtil * 100)}%
                        </span>
                      </div>
                      <ProgressBar
                        value={Math.min(100, m.peakFrictionUtil * 100)}
                        color={m.peakFrictionUtil > 1 ? C.red : C.amber}
                        height={5}
                      />
                      <div className="flex justify-between text-[#A9C0C2] pt-1">
                        <span className="font-sans">Brake threat (BTN)</span>
                        <span className="text-[#E8C49A]">{m.btn.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-[#A9C0C2]">
                        <span className="font-sans">Steer threat (STN)</span>
                        <span className="text-[#E8B8A5]">{m.stn.toFixed(2)}</span>
                      </div>
                    </div>
                    <details className="text-[11px] text-[#A9C0C2]">
                      <summary className="cursor-pointer font-medium text-[#E8C49A]">
                        Physics note
                      </summary>
                      <p className="pt-1.5 leading-relaxed">{m.summary}</p>
                    </details>
                  </TiltCard>
                );
              })}
            </div>
          </section>

          {/* 3D Trajectories & Clearance Comparison */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <section className="xl:col-span-8 mm-card-solid p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#F5F0E8]">
                  3D Avoidance Trajectories
                </h3>
                <span className="text-[11px] text-[#A9C0C2]">
                  Height = speed · drag to orbit
                </span>
              </div>
              <div className="mm-viewport-frame">
                <Trajectory3D output={output} className="h-[320px]" />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#A9C0C2]">
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-3 h-1.5 rounded-full bg-[#E8B8A5]" />
                  Braking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-3 h-1.5 rounded-full bg-[#A9C5A0]" />
                  Steering
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-3 h-1.5 rounded-full bg-[#E8C49A]" />
                  Combined
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="w-3 h-1.5 rounded-full bg-[#F5F0E8]" />
                  Pedestrian
                </span>
              </div>
            </section>
            <section className="xl:col-span-4 mm-card-solid p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#F5F0E8]">
                Clearance by Manoeuvre
              </h3>
              <div className="mm-viewport-frame">
                <Clearance3D output={output} className="h-[320px]" />
              </div>
              <p className="text-[11px] text-[#A9C0C2] leading-relaxed">
                Disc height represents minimum gap to the pedestrian. Below the plate indicates contact.
              </p>
            </section>
          </div>

          {/* Analytical Charts: Stopping Curve + Friction Circle */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <section className="md:col-span-7 mm-card p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#F5F0E8]">
                  Stopping Distance vs Speed
                </h3>
                <span className="font-mono-num text-[11px] text-[#E8C49A]">
                  μ = {output.effectiveParams.friction.toFixed(2)}
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={stoppingCurve}
                    margin={{ top: 6, right: 10, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke={WS_COLORS.grid} strokeDasharray="3 3" />
                    <XAxis dataKey="speed" stroke="#A9C0C2" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#A9C0C2" tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D333B',
                        border: '1px solid rgba(160,195,190,0.32)',
                        borderRadius: '10px',
                        fontSize: 11,
                        color: '#F5F0E8',
                      }}
                    />
                    <ReferenceLine
                      x={`${output.effectiveParams.riderSpeedKmh}`}
                      stroke="#F5F0E8"
                      strokeDasharray="3 3"
                    />
                    <Area
                      type="monotone"
                      dataKey="reaction"
                      stackId="1"
                      stroke="#A9C5A0"
                      fill="#A9C5A0"
                      fillOpacity={0.28}
                      name="Reaction (m)"
                    />
                    <Area
                      type="monotone"
                      dataKey="braking"
                      stackId="1"
                      stroke="#E8C49A"
                      fill="#E8C49A"
                      fillOpacity={0.34}
                      name="Braking (m)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="md:col-span-5 mm-card p-5 space-y-3 flex flex-col items-center justify-center">
              <div className="w-full flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#F5F0E8]">
                  Friction Circle
                </h3>
                <span className="font-mono-num text-[11px] text-[#E8C49A]">
                  {Math.round(output.combined.peakFrictionUtil * 100)}% peak
                </span>
              </div>
              <svg viewBox="-1.3 -1.3 2.6 2.6" className="w-48 h-48">
                <line x1="-1.2" y1="0" x2="1.2" y2="0" stroke="rgba(160,195,190,0.28)" strokeWidth="0.015" />
                <line x1="0" y1="-1.2" x2="0" y2="1.2" stroke="rgba(160,195,190,0.28)" strokeWidth="0.015" />
                <circle
                  cx="0"
                  cy="0"
                  r="1"
                  fill="rgba(169,197,160,0.08)"
                  stroke="#E8C49A"
                  strokeWidth="0.025"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="0.78"
                  fill="none"
                  stroke="#A9C5A0"
                  strokeWidth="0.015"
                  strokeDasharray="0.05 0.04"
                />
                <polyline
                  fill="none"
                  stroke="#F5F0E8"
                  strokeWidth="0.028"
                  points={circlePoints
                    .map((p) => `${p.nx.toFixed(3)},${p.ny.toFixed(3)}`)
                    .join(' ')}
                />
                {circlePoints.slice(-1).map((p, idx) => (
                  <circle key={idx} cx={p.nx} cy={p.ny} r="0.055" fill="#E8C49A" />
                ))}
                <text x="-1.05" y="-0.08" fontSize="0.11" fill="#A9C0C2">
                  −ax
                </text>
                <text x="0.06" y="-1.08" fontSize="0.11" fill="#A9C0C2">
                  ay
                </text>
              </svg>
              <p className="text-[11px] text-[#A9C0C2] text-center">
                Dashed ring shows 0.78·μ·g two-wheeler roll stability limit.
              </p>
            </section>
          </div>

          {/* Monte Carlo Clearance Distribution */}
          <section className="mm-card-solid p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#F5F0E8]">
                Monte Carlo Clearance Distribution ({output.monteCarlo.sampleCount} trials)
              </h3>
              <span className="font-mono-num text-xs text-[#A9C0C2]">
                Median {output.monteCarlo.medianClearanceM.toFixed(2)} m · Collision rate{' '}
                <span className="text-[#D9A6A0]">{output.monteCarlo.collisionRate}%</span>
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="mm-viewport-frame">
                  <MonteCarlo3D output={output} className="h-[300px]" />
                </div>
                <p className="text-[11px] text-[#A9C0C2]">
                  Trials grouped by clearance bucket across three slices of reaction time.
                </p>
              </div>
              <div className="space-y-2">
                <div className="mm-viewport-frame">
                  <RiskSurface3D output={output} className="h-[300px]" />
                </div>
                <p className="text-[11px] text-[#A9C0C2]">
                  Feasibility probability across grip and reaction time from the same {output.monteCarlo.sampleCount} trials.
                </p>
              </div>
            </div>
            <details className="text-xs text-[#A9C0C2]">
              <summary className="cursor-pointer font-medium text-[#E8C49A]">
                Show 2D histogram and data table
              </summary>
              <div className="h-48 w-full mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={output.monteCarlo.histogram}
                    margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke={WS_COLORS.grid} strokeDasharray="3 3" />
                    <XAxis dataKey="bucket" stroke="#A9C0C2" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#A9C0C2" tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D333B',
                        border: '1px solid rgba(160,195,190,0.32)',
                        borderRadius: '10px',
                        fontSize: 11,
                        color: '#F5F0E8',
                      }}
                    />
                    <Bar dataKey="count" name="Trials" radius={[6, 6, 0, 0]}>
                      {output.monteCarlo.histogram.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.feasible ? '#A9C5A0' : '#D9A6A0'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto mt-3">
                <table className="w-full font-mono-num text-xs">
                  <thead>
                    <tr className="text-left text-[#A9C0C2] border-b border-[rgba(160,195,190,0.18)]">
                      <th className="py-2 font-sans font-medium">Clearance (m)</th>
                      <th className="py-2 font-sans font-medium text-right">Trials</th>
                      <th className="py-2 font-sans font-medium text-right">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(160,195,190,0.10)]">
                    {output.monteCarlo.histogram.map((h) => (
                      <tr key={h.bucket} className="text-[#F5F0E8]">
                        <td className="py-2">{h.bucket}</td>
                        <td className="py-2 text-right">{h.count}</td>
                        <td
                          className={`py-2 text-right ${
                            h.feasible ? 'text-[#A9C5A0]' : 'text-[#D9A6A0]'
                          }`}
                        >
                          {h.feasible ? 'Feasible' : 'Contact'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  tone = 'text-[#F5F0E8]',
}: {
  label: string;
  value: string;
  sub: string;
  tone?: string;
}) {
  return (
    <div className="mm-card p-4 space-y-1">
      <div className="text-[11px] font-medium text-[#A9C0C2]">{label}</div>
      <div className={`font-mono-num text-xl font-medium ${tone}`}>{value}</div>
      <div className="text-[11px] text-[#A9C0C2]/85 truncate">{sub}</div>
    </div>
  );
}

function SimSlider({
  label,
  unit,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[#A9C0C2]">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={Number(value.toFixed(2))}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (!Number.isNaN(parsed)) {
                onChange(Math.min(max, Math.max(min, parsed)));
              }
            }}
            aria-label={label}
            className="w-16 text-right rounded-lg bg-[rgba(9,45,53,0.72)] border border-[rgba(160,195,190,0.20)] px-2 py-0.5 font-mono-num text-xs text-[#E8C49A] focus:outline-none focus:border-[#E8C49A]"
          />
          {unit && <span className="text-[11px] text-[#A9C0C2] w-8">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        className="mm-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}
