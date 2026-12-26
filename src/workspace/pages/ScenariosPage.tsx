import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Play,
  Box,
  X,
  Check,
  Download,
  Search,
  FileCode2,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ScenarioRecord } from '../../firebase/types';
import { PedestrianBehavior, SimulationParams } from '../../simulation/types';
import { SCENARIOS } from '../../data/scenarios';
import { exportScenarioJSON } from '../../utils/exportReports';
import { PageHeader, EmptyPanel, formatWorkspaceDate } from '../ui';
import { TiltCard } from '../visuals';
import { Diorama } from '../three3d/Diorama';

const DEFAULT_PARAMS: SimulationParams = { ...SCENARIOS[0].params };

export function ScenariosPage() {
  const {
    activeWorkspace,
    activeRole,
    projects,
    activeProjectId,
    setActiveProjectId,
    scenarios,
    createScenario,
    updateScenario,
    deleteScenario,
    loadScenarioIntoSim,
    requestConfirm,
  } = useWorkspace();
  const navigate = useNavigate();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ScenarioRecord | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [formError, setFormError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const visibleScenarios = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((s) => {
      const matchesProject = !activeProjectId || s.projectId === activeProjectId;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        s.configuration.params.pedBehavior.toLowerCase().includes(q);
      return matchesProject && matchesQuery;
    });
  }, [scenarios, activeProjectId, query]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setProjectId(activeProjectId || projects[0]?.id || '');
    setParams({ ...SCENARIOS[0].params });
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (scn: ScenarioRecord) => {
    setEditing(scn);
    setName(scn.name);
    setDescription(scn.description || '');
    setProjectId(scn.projectId || '');
    setParams({ ...scn.configuration.params });
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Scenario name is required.');
      return;
    }
    if (editing) {
      await updateScenario(editing.id, { name, description, projectId, params });
    } else {
      await createScenario({ name, description, projectId, params });
    }
    setShowForm(false);
    setEditing(null);
  };

  if (!activeWorkspace) {
    return (
      <EmptyPanel
        title="No workspace selected"
        description="Open or create a workspace to manage saved road scenarios."
        icon={<FileCode2 className="w-5 h-5" />}
        action={
          <button
            onClick={() => navigate('/workspace/workspaces')}
            className="mm-btn-primary"
          >
            My Workspaces
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`Scenarios · ${activeWorkspace.name}`}
        title="Saved Road Scenarios"
        description="Browse reproducible road situations and load any configuration directly into the simulator."
        actions={
          canEdit && (
            <button onClick={openCreate} className="mm-btn-primary px-5 py-2.5">
              <Plus className="w-4 h-4" />
              <span>New Scenario</span>
            </button>
          )
        }
      />

      {/* Search & Project Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A9C0C2]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scenarios by name or behavior..."
            className="mm-input pl-9 py-2 text-xs"
          />
        </div>
        <select
          value={activeProjectId}
          onChange={(e) => setActiveProjectId(e.target.value)}
          aria-label="Filter by project"
          className="mm-input sm:w-56 py-2 text-xs"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mm-card-solid p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#F5F0E8]">
              {editing ? `Edit Scenario — ${editing.name}` : 'Create Road Scenario'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="mm-btn-icon"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {formError && (
            <p className="rounded-xl border border-[rgba(217,166,160,0.45)] bg-[rgba(217,166,160,0.12)] px-3 py-2 text-xs text-[#F5D0CC]">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-medium text-[#A9C0C2]">Scenario name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Evening Arterial — Occluded Zebra"
                className="mm-input"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Project</span>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="mm-input"
              >
                <option value="">Unassigned</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block md:col-span-3">
              <span className="text-xs font-medium text-[#A9C0C2]">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context, obstruction details, or expected road surface condition."
                className="mm-input"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[rgba(160,195,190,0.16)] grid grid-cols-2 md:grid-cols-4 gap-4">
            <NumField
              label="Rider speed (km/h)"
              min={15}
              max={75}
              step={1}
              value={params.riderSpeedKmh}
              onChange={(v) => setParams((p) => ({ ...p, riderSpeedKmh: v }))}
            />
            <NumField
              label="Pedestrian speed (m/s)"
              min={0.6}
              max={3.2}
              step={0.1}
              value={params.pedSpeedMs}
              onChange={(v) => setParams((p) => ({ ...p, pedSpeedMs: v }))}
            />
            <NumField
              label="Reaction time (s)"
              min={0.4}
              max={1.8}
              step={0.05}
              value={params.reactionTimeS}
              onChange={(v) => setParams((p) => ({ ...p, reactionTimeS: v }))}
            />
            <NumField
              label="Friction coeff (μ)"
              min={0.25}
              max={0.9}
              step={0.02}
              value={params.friction}
              onChange={(v) => setParams((p) => ({ ...p, friction: v }))}
            />
            <NumField
              label="Visibility (m)"
              min={8}
              max={50}
              step={1}
              value={params.visibilityM}
              onChange={(v) => setParams((p) => ({ ...p, visibilityM: v }))}
            />
            <NumField
              label="Lateral space (m)"
              min={1.0}
              max={4.5}
              step={0.1}
              value={params.lateralSpaceM}
              onChange={(v) => setParams((p) => ({ ...p, lateralSpaceM: v }))}
            />
            <NumField
              label="Parked car offset (m)"
              min={1.0}
              max={10.0}
              step={0.2}
              value={params.parkedVehicleOffsetM}
              onChange={(v) => setParams((p) => ({ ...p, parkedVehicleOffsetM: v }))}
            />
            <label className="space-y-1.5 block">
              <span className="text-[11px] font-medium text-[#A9C0C2]">Pedestrian behaviour</span>
              <select
                value={params.pedBehavior}
                onChange={(e) =>
                  setParams((p) => ({
                    ...p,
                    pedBehavior: e.target.value as PedestrianBehavior,
                  }))
                }
                className="mm-input py-2 text-xs"
              >
                <option value="steady">Steady</option>
                <option value="hesitate">Hesitate</option>
                <option value="dash">Dash</option>
                <option value="reverse">Reverse</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-[#F5F0E8]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.hasParkedVehicle}
                onChange={(e) =>
                  setParams((p) => ({ ...p, hasParkedVehicle: e.target.checked }))
                }
              />
              <span>Parked vehicle obstruction</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.hasRefugeIsland}
                onChange={(e) =>
                  setParams((p) => ({ ...p, hasRefugeIsland: e.target.checked }))
                }
              />
              <span>Central refuge island</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.hasTrafficCalming}
                onChange={(e) =>
                  setParams((p) => ({ ...p, hasTrafficCalming: e.target.checked }))
                }
              />
              <span>Traffic calming speed table</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.improvedLighting}
                onChange={(e) =>
                  setParams((p) => ({ ...p, improvedLighting: e.target.checked }))
                }
              />
              <span>Improved street lighting</span>
            </label>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button type="submit" className="mm-btn-primary px-5">
              <Check className="w-3.5 h-3.5" />
              <span>{editing ? 'Update Scenario' : 'Save Scenario'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="mm-btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Ready-made Presets Strip */}
      {canEdit && !showForm && (
        <section className="space-y-3">
          <div className="text-xs font-medium text-[#A9C0C2]">
            Start from a reference preset
          </div>
          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {SCENARIOS.map((preset) => (
              <TiltCard
                as="button"
                key={preset.id}
                max={4}
                onClick={() => {
                  openCreate();
                  setName(preset.title);
                  setParams({ ...preset.params });
                }}
                className="mm-card-solid shrink-0 w-52 text-left overflow-hidden cursor-pointer"
                ariaLabel={`Start from ${preset.title}`}
              >
                <Diorama
                  kind="scenario"
                  params={preset.params}
                  seed={preset.id}
                  label={`${preset.title} 3D model`}
                />
                <div className="p-3">
                  <div className="font-display text-xs font-semibold text-[#F5F0E8] truncate">
                    {preset.title}
                  </div>
                  <div className="text-[11px] text-[#A9C0C2] truncate mt-0.5">
                    {preset.subtitle}
                  </div>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>
      )}

      {/* Scenario Cards Grid */}
      {visibleScenarios.length === 0 ? (
        <EmptyPanel
          title="No matching scenarios"
          description="Define a road encounter with speed, friction, visibility, and pedestrian behavior parameters to run reproducible physics simulations."
          icon={<FileCode2 className="w-5 h-5" />}
          action={
            canEdit && (
              <button onClick={openCreate} className="mm-btn-primary">
                Create First Scenario
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {visibleScenarios.map((scn, idx) => {
            const p = scn.configuration.params;
            const prj = projects.find((x) => x.id === scn.projectId);
            return (
              <TiltCard
                key={scn.id}
                max={3}
                className="mm-card-solid mm-rise overflow-hidden flex flex-col"
              >
                <div
                  className="relative border-b border-[rgba(160,195,190,0.18)]"
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <Diorama
                    kind="scenario"
                    params={p}
                    seed={scn.id}
                    label={`${scn.name} 3D model`}
                  />
                  {prj && (
                    <span className="absolute left-3 top-3 px-2.5 py-0.5 rounded-full text-[11px] bg-[rgba(9,45,53,0.86)] border border-[rgba(160,195,190,0.28)] text-[#E8C49A] max-w-[72%] truncate">
                      {prj.title}
                    </span>
                  )}
                </div>
                <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F5F0E8] leading-snug">
                      {scn.name}
                    </h3>
                    <p className="text-xs text-[#A9C0C2] line-clamp-2 mt-0.5 leading-relaxed">
                      {scn.description || `Updated ${formatWorkspaceDate(scn.updatedAt)}`}
                    </p>
                  </div>

                  {/* Clean unboxed parameter specs */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-mono-num mm-surface-inset p-3">
                    <div className="flex justify-between">
                      <span className="font-sans text-[#A9C0C2]">Speed</span>
                      <span className="text-[#F5F0E8]">{p.riderSpeedKmh} km/h</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-[#A9C0C2]">Friction</span>
                      <span className="text-[#E8C49A]">μ {p.friction.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-[#A9C0C2]">Reaction</span>
                      <span className="text-[#F5F0E8]">{p.reactionTimeS.toFixed(2)} s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-[#A9C0C2]">Sight</span>
                      <span className="text-[#F5F0E8]">
                        {p.visibilityM} m{p.hasParkedVehicle ? ' · occ' : ''}
                      </span>
                    </div>
                    <div className="col-span-2 pt-1 mt-0.5 border-t border-[rgba(160,195,190,0.12)] flex justify-between">
                      <span className="font-sans text-[#A9C0C2]">Pedestrian</span>
                      <span className="capitalize text-[#E8B8A5]">
                        {p.pedBehavior} · {p.pedSpeedMs} m/s
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-auto pt-1">
                    <button
                      onClick={() => {
                        loadScenarioIntoSim(scn);
                        navigate('/workspace/simulation');
                      }}
                      className="mm-btn-primary py-2 px-3.5"
                      title="Run in Workspace Simulation"
                    >
                      <Play className="w-3 h-3" />
                      <span>Simulate</span>
                    </button>
                    <button
                      onClick={() => {
                        loadScenarioIntoSim(scn);
                        navigate('/?view=simulation');
                      }}
                      className="mm-btn-icon"
                      title="Open in 3D Stage"
                    >
                      <Box className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => exportScenarioJSON(scn, activeWorkspace.name)}
                      className="mm-btn-icon"
                      title="Export JSON"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    {canEdit && (
                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          onClick={() => openEdit(scn)}
                          className="mm-btn-icon"
                          title="Edit scenario"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            requestConfirm({
                              title: `Delete "${scn.name}"?`,
                              description:
                                'This permanently removes the saved scenario configuration.',
                              confirmLabel: 'Delete Scenario',
                              danger: true,
                              onConfirm: () => deleteScenario(scn.id),
                            })
                          }
                          className="mm-btn-icon hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                          title="Delete scenario"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NumField({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="space-y-1.5 block">
      <span className="text-[11px] font-medium text-[#A9C0C2]">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          if (!Number.isNaN(parsed)) onChange(parsed);
        }}
        className="mm-input py-2 font-mono-num text-xs"
      />
    </label>
  );
}
