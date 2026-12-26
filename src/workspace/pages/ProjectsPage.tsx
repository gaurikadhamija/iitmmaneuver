import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowRight,
  X,
  Check,
  MapPin,
  Play,
  Search,
  FolderKanban,
} from 'lucide-react';
import { TiltCard } from '../visuals';
import { Diorama } from '../three3d/Diorama';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ProjectRecord, ProjectStatus } from '../../firebase/types';
import {
  PageHeader,
  EmptyPanel,
  formatWorkspaceDate,
  projectStatusColor,
  projectStatusLabel,
} from '../ui';

export function ProjectsPage() {
  const {
    activeWorkspace,
    activeRole,
    projects,
    scenarios,
    createProject,
    updateProject,
    deleteProject,
    setActiveProjectId,
    loadScenarioIntoSim,
    requestConfirm,
  } = useWorkspace();
  const navigate = useNavigate();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';
  const [filterStatus, setFilterStatus] = useState<'all' | ProjectStatus>('all');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('Intersection Safety');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [formError, setFormError] = useState<string | null>(null);

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [projects, filterStatus, query]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setLocation('');
    setCategory('Intersection Safety');
    setStatus('planning');
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (p: ProjectRecord) => {
    setEditing(p);
    setTitle(p.title);
    setDescription(p.description || '');
    setLocation(p.location || '');
    setCategory(p.category || 'Intersection Safety');
    setStatus(p.status);
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Project title is required.');
      return;
    }
    if (editing) {
      await updateProject(editing.id, { title, description, location, category, status });
    } else {
      await createProject({ title, description, location, category, status });
    }
    setShowForm(false);
    setEditing(null);
  };

  if (!activeWorkspace) {
    return (
      <EmptyPanel
        title="No workspace selected"
        description="Select or create a workspace first to manage engineering projects."
        icon={<FolderKanban className="w-5 h-5" />}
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
        kicker={`Projects · ${activeWorkspace.name}`}
        title="Engineering Projects"
        description="Group related road scenarios, corridor studies, and safety evaluations inside this workspace."
        actions={
          canEdit && (
            <button onClick={openCreate} className="mm-btn-primary px-5 py-2.5">
              <Plus className="w-4 h-4" />
              <span>New Project</span>
            </button>
          )
        }
      />

      {/* Search & Status Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[rgba(160,195,190,0.20)] bg-[rgba(9,45,53,0.58)] p-1">
          {(['all', 'planning', 'in_progress', 'analysis_complete', 'archived'] as const).map(
            (s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filterStatus === s
                    ? 'bg-[rgba(232,196,154,0.18)] text-[#E8C49A]'
                    : 'text-[#A9C0C2] hover:text-[#F5F0E8]'
                }`}
              >
                {s === 'all' ? 'All Projects' : projectStatusLabel(s)}
              </button>
            )
          )}
        </div>
        <div className="relative md:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A9C0C2]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            className="mm-input pl-9 py-2 text-xs"
          />
        </div>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mm-card-solid p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#F5F0E8]">
              {editing ? `Edit Project — ${editing.title}` : 'Create Project'}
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Project title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Hostel Gate Zebra Crossing Audit"
                className="mm-input"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Location / corridor</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="North Gate Arterial"
                className="mm-input"
              />
            </label>
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-medium text-[#A9C0C2]">Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Scope, key safety question, and planned interventions."
                className="mm-input resize-y"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Category</span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mm-input"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="mm-input"
              >
                <option value="planning">Planning</option>
                <option value="in_progress">In Progress</option>
                <option value="analysis_complete">Analysis Complete</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2.5 pt-1">
            <button type="submit" className="mm-btn-primary px-5">
              <Check className="w-3.5 h-3.5" />
              <span>{editing ? 'Save Changes' : 'Create Project'}</span>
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

      {/* Projects Grid */}
      {visibleProjects.length === 0 ? (
        <EmptyPanel
          title="No projects match this filter"
          description="Create a project to organize scenarios, baseline simulations, and intervention comparisons."
          icon={<FolderKanban className="w-5 h-5" />}
          action={
            canEdit && (
              <button onClick={openCreate} className="mm-btn-primary">
                Create Project
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleProjects.map((p, idx) => {
            const linked = scenarios.filter((s) => s.projectId === p.id);
            const stages: ProjectStatus[] = ['planning', 'in_progress', 'analysis_complete'];
            const stageIdx = p.status === 'archived' ? 2 : stages.indexOf(p.status);
            return (
              <TiltCard
                key={p.id}
                max={3}
                className="mm-card-solid mm-rise overflow-hidden flex flex-col"
              >
                <div
                  className="relative border-b border-[rgba(160,195,190,0.18)]"
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  <Diorama
                    kind="site"
                    pins={linked.length}
                    seed={p.id}
                    tone={
                      p.status === 'analysis_complete'
                        ? 0x8ca67b
                        : p.status === 'archived'
                          ? 0x6e5440
                          : 0xa47753
                    }
                    label={`${p.title} site model with ${linked.length} scenario pins`}
                  />
                  <span
                    className={`absolute left-3.5 top-3.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[rgba(9,45,53,0.86)] border border-[rgba(160,195,190,0.28)] ${projectStatusColor(p.status)}`}
                  >
                    {projectStatusLabel(p.status)}
                  </span>
                </div>
                <div className="p-5 space-y-4 flex-1 flex flex-col">
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="font-display text-lg font-semibold text-[#F5F0E8] leading-snug">
                      {p.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A9C0C2]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#E8C49A]" />
                        {p.location || p.category || 'Intersection Safety'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-[11px]">
                        Updated {formatWorkspaceDate(p.updatedAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#A9C0C2] leading-relaxed line-clamp-2">
                      {p.description || 'No description added yet.'}
                    </p>
                  </div>

                  {/* Stage tracker */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      {stages.map((st, i) => (
                        <div
                          key={st}
                          className="flex-1 h-1.5 rounded-full"
                          style={{
                            background:
                              i <= stageIdx ? '#E8C49A' : 'rgba(160,195,190,0.18)',
                            opacity: p.status === 'archived' ? 0.5 : 1,
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between text-[11px] text-[#A9C0C2]">
                      <span>Planning</span>
                      <span>In progress</span>
                      <span>Analysed</span>
                    </div>
                  </div>

                  {/* Linked scenarios */}
                  <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                    {linked.length === 0 && (
                      <span className="text-xs text-[#A9C0C2]">No scenarios linked yet</span>
                    )}
                    {linked.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => {
                          loadScenarioIntoSim(s);
                          navigate('/workspace/simulation');
                        }}
                        title={`${s.configuration.params.riderSpeedKmh} km/h · μ ${s.configuration.params.friction} · t_r ${s.configuration.params.reactionTimeS}s — click to simulate`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-[rgba(9,45,53,0.62)] border border-[rgba(160,195,190,0.22)] text-[#F5F0E8] hover:border-[#E8C49A] hover:text-[#E8C49A] transition-colors cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5 text-[#E8C49A]" />
                        <span>{s.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 mt-auto pt-1">
                    <button
                      onClick={() => {
                        setActiveProjectId(p.id);
                        navigate('/workspace/scenarios');
                      }}
                      className="mm-btn-primary py-2 px-3.5"
                    >
                      <span>Scenarios ({linked.length})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {canEdit && (
                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          onClick={() => openEdit(p)}
                          className="mm-btn-icon"
                          title="Edit project"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            requestConfirm({
                              title: `Delete "${p.title}"?`,
                              description: 'This removes the project record from the workspace.',
                              confirmLabel: 'Delete Project',
                              danger: true,
                              onConfirm: () => deleteProject(p.id),
                            })
                          }
                          className="mm-btn-icon hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                          title="Delete project"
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
