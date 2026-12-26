import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Save, Trash2, Download, RotateCcw } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { INTERVENTIONS } from '../../data/scenarios';
import {
  DEFAULT_INTERVENTIONS,
  applyInterventions,
  runSimulation,
} from '../../simulation/engine';
import { exportInterventionPDF } from '../../utils/exportReports';
import { PageHeader, EmptyPanel, formatWorkspaceDate, WS_COLORS } from '../ui';
import { AnimatedNumber, TiltCard, StatusChip, C } from '../visuals';
import { Intervention3D } from '../three3d/siteScenes';
import { StoppingSim3D } from '../three3d/simScenes';

export function InterventionsPage() {
  const {
    activeWorkspace,
    activeRole,
    activeScenarioMeta,
    simParams,
    interventions,
    setInterventions,
    experiments,
    saveInterventionExperiment,
    deleteExperiment,
    requestConfirm,
  } = useWorkspace();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';
  const [expName, setExpName] = useState('');

  const baselineOut = useMemo(() => runSimulation(simParams), [simParams]);
  const modifiedParams = useMemo(
    () => applyInterventions(simParams, interventions),
    [simParams, interventions]
  );
  const modifiedOut = useMemo(() => runSimulation(modifiedParams), [modifiedParams]);

  const anyActive = Object.values(interventions).some(Boolean);

  const comparisonData = [
    {
      metric: 'Stop Dist (m)',
      Baseline: Number(baselineOut.requiredStopDistM.toFixed(1)),
      Modified: Number(modifiedOut.requiredStopDistM.toFixed(1)),
    },
    {
      metric: 'Sightline (m)',
      Baseline: Number(baselineOut.sightline.sightDistanceM.toFixed(1)),
      Modified: Number(modifiedOut.sightline.sightDistanceM.toFixed(1)),
    },
    {
      metric: 'Feasible (%)',
      Baseline: baselineOut.monteCarlo.feasibleRate,
      Modified: modifiedOut.monteCarlo.feasibleRate,
    },
  ];

  const handleToggle = (key: keyof typeof interventions) => {
    setInterventions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    if (!activeWorkspace) return;
    const label =
      expName.trim() ||
      `${activeScenarioMeta?.name || 'Encounter'} — ${
        Object.entries(interventions)
          .filter(([, v]) => v)
          .map(([k]) => INTERVENTIONS.find((i) => i.key === k)?.shortLabel || k)
          .join(' + ') || 'Baseline'
      }`;

    await saveInterventionExperiment({
      name: label,
      projectId: activeScenarioMeta?.projectId,
      baselineParams: simParams,
      modifiedParams,
      toggles: interventions,
      baselineOut,
      modifiedOut,
    });
    setExpName('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Interventions · Counterfactual Geometry Lab"
        title="Road-Design Intervention Lab"
        description={`Compare how road-design improvements shift safety margins. Baseline: ${
          activeScenarioMeta?.name || 'Active Parameters'
        }.`}
        actions={
          <>
            <button
              onClick={() => setInterventions({ ...DEFAULT_INTERVENTIONS })}
              className="mm-btn-ghost"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Toggles</span>
            </button>
            <button
              onClick={() =>
                setInterventions({
                  removeObstruction: true,
                  reduceSpeed: true,
                  relocateCrossing: true,
                  addRefugeIsland: true,
                  trafficCalming: true,
                  improveVisibility: true,
                })
              }
              className="mm-btn-primary"
            >
              Apply Full Redesign
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Toggle Controls */}
        <section className="lg:col-span-4 space-y-2.5 lg:sticky lg:top-20">
          {INTERVENTIONS.map((item) => {
            const active = interventions[item.key];
            return (
              <button
                key={item.key}
                onClick={() => handleToggle(item.key)}
                className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[rgba(31,83,88,0.68)] border-[rgba(232,196,154,0.52)] shadow-[0_12px_28px_-16px_rgba(0,0,0,0.65)]'
                    : 'bg-[rgba(16,59,67,0.52)] border-[rgba(160,195,190,0.20)] hover:border-[rgba(232,196,154,0.34)]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-sm font-semibold text-[#F5F0E8]">
                    {item.index}. {item.label}
                  </span>
                  <span
                    aria-label={active ? 'On' : 'Off'}
                    className={`relative inline-block w-10 h-5 rounded-full shrink-0 transition-colors ${
                      active ? 'bg-[#E8C49A]' : 'bg-[rgba(160,195,190,0.24)]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-[#092D35] transition-all ${
                        active ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </span>
                </div>
                <p className="text-xs text-[#A9C0C2] leading-relaxed">{item.description}</p>
                {active && (
                  <p className="text-[11px] text-[#E8C49A] leading-relaxed mm-rise pt-0.5">
                    {item.mechanism}
                  </p>
                )}
              </button>
            );
          })}
        </section>

        {/* Right: Before vs After Comparisons */}
        <div className="lg:col-span-8 space-y-6">
          <section className="mm-card-solid p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
                Before vs After 3D View
              </h2>
              <div className="flex items-center gap-2 text-xs">
                <StatusChip status={baselineOut.combined.status} />
                <span className="text-[#A9C0C2]">→</span>
                <StatusChip status={modifiedOut.combined.status} />
              </div>
            </div>
            <div className="mm-viewport-frame">
              <Intervention3D
                before={baselineOut}
                after={modifiedOut}
                className="h-[340px] sm:h-[420px]"
              />
            </div>
            <p className="text-xs text-[#A9C0C2]">
              Switch between the baseline road and the redesigned layout.{' '}
              {anyActive ? '' : 'Enable any intervention on the left to inspect its impact.'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  l: 'Stopping Distance',
                  b: baselineOut.requiredStopDistM,
                  m: modifiedOut.requiredStopDistM,
                  u: ' m',
                  d: 1,
                  lower: true,
                },
                {
                  l: 'Sight Distance',
                  b: baselineOut.sightline.sightDistanceM,
                  m: modifiedOut.sightline.sightDistanceM,
                  u: ' m',
                  d: 1,
                  lower: false,
                },
                {
                  l: 'Safety Margin',
                  b: baselineOut.maneuverMarginM,
                  m: modifiedOut.maneuverMarginM,
                  u: ' m',
                  d: 1,
                  lower: false,
                },
                {
                  l: 'Feasible Trials',
                  b: baselineOut.monteCarlo.feasibleRate,
                  m: modifiedOut.monteCarlo.feasibleRate,
                  u: '%',
                  d: 0,
                  lower: false,
                },
              ].map((k) => {
                const delta = k.m - k.b;
                const better = k.lower ? delta < -0.05 : delta > 0.05;
                const worse = k.lower ? delta > 0.05 : delta < -0.05;
                return (
                  <TiltCard key={k.l} className="mm-surface-inset p-3.5 space-y-1">
                    <div className="text-[11px] text-[#A9C0C2]">{k.l}</div>
                    <div className="font-mono-num text-xl font-medium text-[#F5F0E8]">
                      <AnimatedNumber value={k.m} decimals={k.d} suffix={k.u} />
                    </div>
                    <div
                      className="text-[11px] font-mono-num"
                      style={{ color: better ? C.green : worse ? C.red : C.copper }}
                    >
                      {delta > 0 ? '+' : ''}
                      {delta.toFixed(k.d)}
                      {k.u}{' '}
                      <span className="text-[#A9C0C2]">from {k.b.toFixed(k.d)}</span>
                    </div>
                  </TiltCard>
                );
              })}
            </div>
          </section>

          <section className="mm-card-solid p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#F5F0E8]">
              Stopping Distance With Fixes Applied
            </h2>
            <div className="mm-viewport-frame">
              <StoppingSim3D output={modifiedOut} className="h-[320px]" />
            </div>
          </section>

          <section className="mm-card p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Metric Comparison
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={comparisonData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid stroke={WS_COLORS.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="metric" stroke="#A9C0C2" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#A9C0C2" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D333B',
                      border: '1px solid rgba(160,195,190,0.32)',
                      borderRadius: '10px',
                      fontSize: 11,
                      color: '#F5F0E8',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#A9C0C2' }} />
                  <Bar dataKey="Baseline" fill="rgba(160,195,190,0.38)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Modified" fill="#E8C49A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <details className="group">
              <summary className="cursor-pointer text-xs font-medium text-[#E8C49A] hover:text-[#F5F0E8]">
                Show detailed comparison table
              </summary>
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-xs border-collapse font-mono-num">
                  <thead>
                    <tr className="text-left text-[#A9C0C2] border-b border-[rgba(160,195,190,0.2)]">
                      <th className="py-2 font-sans font-medium">Metric</th>
                      <th className="py-2 font-sans font-medium text-right">Baseline</th>
                      <th className="py-2 font-sans font-medium text-right">Modified</th>
                      <th className="py-2 font-sans font-medium text-right">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(160,195,190,0.12)]">
                    {[
                      {
                        label: 'Stopping Distance',
                        b: baselineOut.requiredStopDistM,
                        m: modifiedOut.requiredStopDistM,
                        unit: 'm',
                        lowerBetter: true,
                      },
                      {
                        label: 'Sight Distance',
                        b: baselineOut.sightline.sightDistanceM,
                        m: modifiedOut.sightline.sightDistanceM,
                        unit: 'm',
                        lowerBetter: false,
                      },
                      {
                        label: 'Manoeuvre Margin',
                        b: baselineOut.maneuverMarginM,
                        m: modifiedOut.maneuverMarginM,
                        unit: 'm',
                        lowerBetter: false,
                      },
                      {
                        label: 'Combined Min Clearance',
                        b: baselineOut.combined.minClearanceM,
                        m: modifiedOut.combined.minClearanceM,
                        unit: 'm',
                        lowerBetter: false,
                      },
                      {
                        label: 'Monte Carlo Feasible Rate',
                        b: baselineOut.monteCarlo.feasibleRate,
                        m: modifiedOut.monteCarlo.feasibleRate,
                        unit: '%',
                        lowerBetter: false,
                      },
                    ].map((row) => {
                      const delta = row.m - row.b;
                      const improved = row.lowerBetter ? delta < -0.05 : delta > 0.05;
                      return (
                        <tr key={row.label}>
                          <td className="py-2.5 font-sans text-[#F5F0E8]">{row.label}</td>
                          <td className="py-2.5 text-right text-[#A9C0C2]">
                            {row.b.toFixed(row.unit === '%' ? 0 : 1)} {row.unit}
                          </td>
                          <td className="py-2.5 text-right text-[#F5F0E8]">
                            {row.m.toFixed(row.unit === '%' ? 0 : 1)} {row.unit}
                          </td>
                          <td
                            className={`py-2.5 text-right ${
                              improved ? 'text-[#A9C5A0]' : 'text-[#A9C0C2]'
                            }`}
                          >
                            {delta > 0 ? '+' : ''}
                            {delta.toFixed(row.unit === '%' ? 0 : 1)} {row.unit}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </details>

            {canEdit && activeWorkspace && (
              <div className="pt-4 border-t border-[rgba(160,195,190,0.16)] flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={expName}
                  onChange={(e) => setExpName(e.target.value)}
                  placeholder="Experiment name (e.g. Daylight + Refuge Island)"
                  className="mm-input flex-1 py-2 text-xs"
                />
                <button onClick={handleSave} className="mm-btn-primary px-5">
                  <Save className="w-3.5 h-3.5" />
                  <span>{anyActive ? 'Save Experiment' : 'Save Baseline'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Saved Studies */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Saved Intervention Studies{' '}
              <span className="font-mono-num text-sm font-normal text-[#A9C0C2]">
                ({experiments.length})
              </span>
            </h2>
            {experiments.length === 0 ? (
              <EmptyPanel
                title="No saved intervention studies yet"
                description="Toggle one or more road-design interventions above and save the experiment to keep the comparison."
              />
            ) : (
              <div className="space-y-3">
                {experiments.map((exp) => {
                  const c = exp.comparisonResults;
                  return (
                    <article
                      key={exp.id}
                      className="mm-card mm-rise p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="font-display text-sm font-semibold text-[#F5F0E8]">
                          {exp.name}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono-num text-[#A9C0C2]">
                          <span>
                            Stop{' '}
                            <span
                              style={{
                                color:
                                  c.modifiedStopDistM < c.baselineStopDistM
                                    ? C.green
                                    : C.champagne,
                              }}
                            >
                              {c.baselineStopDistM}→{c.modifiedStopDistM}m
                            </span>
                          </span>
                          <span>
                            Sight{' '}
                            <span
                              style={{
                                color:
                                  c.modifiedSightDistM > c.baselineSightDistM
                                    ? C.green
                                    : C.champagne,
                              }}
                            >
                              {c.baselineSightDistM}→{c.modifiedSightDistM}m
                            </span>
                          </span>
                          <span>
                            Feasible{' '}
                            <span
                              style={{
                                color:
                                  c.modifiedFeasiblePct > c.baselineFeasiblePct
                                    ? C.green
                                    : C.champagne,
                              }}
                            >
                              {c.baselineFeasiblePct}→{c.modifiedFeasiblePct}%
                            </span>
                          </span>
                        </div>
                        <div className="text-[11px] text-[#A9C0C2]">
                          Saved {formatWorkspaceDate(exp.createdAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {activeWorkspace && (
                          <button
                            onClick={() => exportInterventionPDF(activeWorkspace, exp)}
                            className="mm-btn-secondary py-2 px-3"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                        )}
                        {canEdit && (
                          <button
                            onClick={() =>
                              requestConfirm({
                                title: `Delete "${exp.name}"?`,
                                description:
                                  'This permanently deletes the saved intervention comparison.',
                                confirmLabel: 'Delete Study',
                                danger: true,
                                onConfirm: () => deleteExperiment(exp.id),
                              })
                            }
                            className="mm-btn-icon hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                            title="Delete experiment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
