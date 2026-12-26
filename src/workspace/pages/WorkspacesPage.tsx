import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUpRight,
  X,
  Check,
  Search,
  FolderKanban,
  Layers3,
  Activity,
  Users,
  LockKeyhole,
  Globe2,
  ArrowRight,
  CalendarDays,
  Inbox,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { WorkspaceRecord } from '../../firebase/types';
import { formatWorkspaceDate } from '../ui';
import {
  WorkspaceSummary,
  RecentActivity,
  isShared,
  statusOf,
} from '../WorkspaceInsights';

const categories = [
  'Campus Road Safety Study',
  'Urban Intersection Analysis',
  'Road Safety Hackathon',
  'Pedestrian Crossing Research',
  'Highway Corridor Audit',
];

const accents = [
  { glow: 'from-[#E8C49A]/16 to-transparent', color: '#E8C49A' },
  { glow: 'from-[#A9C5A0]/16 to-transparent', color: '#A9C5A0' },
  { glow: 'from-[#E8B8A5]/16 to-transparent', color: '#E8B8A5' },
  { glow: 'from-[#D9A6A0]/16 to-transparent', color: '#D9A6A0' },
];

export function WorkspacesPage() {
  const {
    isDemo,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    invitations,
    respondInvitation,
    requestConfirm,
    activity,
  } = useWorkspace();
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<WorkspaceRecord | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [visibility, setVisibility] = useState<'private' | 'shared'>('private');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'personal' | 'shared'>('all');

  const visibleWorkspaces = useMemo(
    () =>
      workspaces.filter(({ workspace, role }) => {
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          [workspace.name, workspace.description, workspace.category].some((value) =>
            value?.toLowerCase().includes(q)
          );
        const matchesFilter =
          filter === 'all' || isShared({ workspace, role }) === (filter === 'shared');
        return matchesQuery && matchesFilter;
      }),
    [workspaces, query, filter]
  );

  const totals = useMemo(
    () =>
      workspaces.reduce(
        (acc, item) => ({
          projects: acc.projects + (item.workspace.projectCount || 0),
          scenarios: acc.scenarios + (item.workspace.scenarioCount || 0),
          runs: acc.runs + (item.workspace.runCount || 0),
        }),
        { projects: 0, scenarios: 0, runs: 0 }
      ),
    [workspaces]
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDesc('');
    setCategory(categories[0]);
    setVisibility('private');
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (ws: WorkspaceRecord) => {
    setEditing(ws);
    setName(ws.name);
    setDesc(ws.description || '');
    setCategory(ws.category || categories[0]);
    setVisibility(ws.visibility);
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Give this workspace a name before saving.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      if (editing) {
        await updateWorkspace(editing.id, {
          name: name.trim(),
          description: desc.trim(),
          category,
          visibility,
        });
      } else {
        await createWorkspace({
          name: name.trim(),
          description: desc.trim(),
          category,
          visibility,
        });
      }
      setShowForm(false);
      setEditing(null);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not save this workspace. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pendingInvites = invitations.filter((i) => i.status === 'pending');

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-[22px] border border-[rgba(160,195,190,0.24)] bg-[radial-gradient(ellipse_at_85%_0%,rgba(232,196,154,0.14),transparent_48%),linear-gradient(145deg,#103B43_0%,#092D35_65%,#0D3841_100%)] px-6 py-7 md:px-9 md:py-8 shadow-[0_20px_48px_-24px_rgba(2,14,18,0.85)]">
        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl space-y-3.5">
            <div className="text-xs font-medium text-[#E8C49A]">
              Workspace Directory ·{' '}
              <span className="text-[#A9C0C2] font-normal">
                {isDemo ? 'Local browser storage (Demo)' : 'Cloud sync (Firestore)'}
              </span>
            </div>
            <h1 className="font-display text-3xl md:text-[38px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F5F0E8] text-balance">
              Every study, <span className="text-[#E8C49A]">organized.</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#A9C0C2]">
              A dedicated home for corridor studies, intersection models, and road-safety
              interventions. Switch between studies or start a new investigation.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button onClick={openCreate} className="mm-btn-primary px-5 py-2.5">
                <Plus className="h-4 w-4" />
                <span>New Workspace</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 xl:min-w-[360px]">
            {[
              { label: 'Projects', value: totals.projects, icon: FolderKanban, color: '#E8C49A' },
              { label: 'Scenarios', value: totals.scenarios, icon: Layers3, color: '#E8B8A5' },
              { label: 'Sim Runs', value: totals.runs, icon: Activity, color: '#A9C5A0' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div
                key={label}
                className="rounded-2xl border border-[rgba(160,195,190,0.20)] bg-[rgba(9,45,53,0.58)] px-4 py-4"
              >
                <Icon className="mb-2.5 h-4 w-4" style={{ color }} />
                <div className="font-display text-2xl font-semibold tabular-nums text-[#F5F0E8] leading-none">
                  {value}
                </div>
                <div className="mt-1.5 text-[11px] text-[#A9C0C2]">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WorkspaceSummary
        items={workspaces}
        activity={activity}
        onOpen={(id) => {
          selectWorkspace(id);
          navigate('/workspace/overview');
        }}
      />

      {/* Create / Edit Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#05181D]/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="my-auto w-full max-w-2xl mm-card-solid p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#E8C49A]">Workspace Setup</div>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#F5F0E8]">
                  {editing ? 'Edit workspace' : 'Create a workspace'}
                </h2>
                <p className="mt-1 text-xs text-[#A9C0C2]">
                  Organize your road-safety study. You can update these details anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="mm-btn-icon"
                aria-label="Close form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-[rgba(217,166,160,0.45)] bg-[rgba(217,166,160,0.12)] px-3.5 py-2.5 text-xs text-[#F5D0CC]"
              >
                {formError}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 sm:col-span-2 block">
                <span className="text-xs font-medium text-[#A9C0C2]">Workspace name</span>
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. North Campus Crossing Audit"
                  className="mm-input"
                />
              </label>

              <label className="space-y-1.5 sm:col-span-2 block">
                <span className="text-xs font-medium text-[#A9C0C2]">Study category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mm-input"
                >
                  {categories.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 sm:col-span-2 block">
                <span className="text-xs font-medium text-[#A9C0C2]">Description</span>
                <textarea
                  rows={3}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Add a short note about the location, safety question, or intended outcome..."
                  className="mm-input resize-y"
                />
              </label>

              <div className="space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-[#A9C0C2]">Access level</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      visibility === 'private'
                        ? 'border-[#E8C49A] bg-[rgba(232,196,154,0.12)]'
                        : 'border-[rgba(160,195,190,0.22)] bg-[rgba(9,45,53,0.55)] hover:border-[rgba(232,196,154,0.4)]'
                    }`}
                  >
                    <LockKeyhole
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        visibility === 'private' ? 'text-[#E8C49A]' : 'text-[#A9C0C2]'
                      }`}
                    />
                    <span>
                      <strong className="block text-xs text-[#F5F0E8]">Private</strong>
                      <small className="mt-0.5 block text-[11px] leading-4 text-[#A9C0C2]">
                        Only you and invited members.
                      </small>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('shared')}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      visibility === 'shared'
                        ? 'border-[#E8C49A] bg-[rgba(232,196,154,0.12)]'
                        : 'border-[rgba(160,195,190,0.22)] bg-[rgba(9,45,53,0.55)] hover:border-[rgba(232,196,154,0.4)]'
                    }`}
                  >
                    <Users
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        visibility === 'shared' ? 'text-[#E8C49A]' : 'text-[#A9C0C2]'
                      }`}
                    />
                    <span>
                      <strong className="block text-xs text-[#F5F0E8]">Team shared</strong>
                      <small className="mt-0.5 block text-[11px] leading-4 text-[#A9C0C2]">
                        Collaborate with your research team.
                      </small>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[rgba(160,195,190,0.16)] pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="mm-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="mm-btn-primary px-5">
                <Check className="h-4 w-4" />
                <span>
                  {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Workspace'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pending Invitations */}
      {!isDemo && pendingInvites.length > 0 && (
        <section className="mm-card border-[rgba(232,196,154,0.38)] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#E8C49A]">
            <Inbox className="h-4 w-4" />
            <span>Pending Invitations ({pendingInvites.length})</span>
          </div>
          <div className="divide-y divide-[rgba(160,195,190,0.14)]">
            {pendingInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#F5F0E8]">{inv.workspaceName}</span>
                  <span className="ml-2 text-[#A9C0C2]">
                    · {inv.role} · from {inv.invitedByName || 'workspace owner'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => respondInvitation(inv, true)}
                    className="mm-btn-primary py-1.5 px-3.5"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => respondInvitation(inv, false)}
                    className="mm-btn-secondary py-1.5 px-3.5"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Workspace Library */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F0E8]">
              All Workspaces{' '}
              <span className="text-sm font-normal text-[#A9C0C2] font-mono-num">
                ({workspaces.length})
              </span>
            </h2>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-0 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A9C0C2]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search workspaces..."
                className="mm-input pl-9 py-2 text-xs"
              />
            </div>
            <div className="inline-flex items-center gap-1 rounded-xl border border-[rgba(160,195,190,0.20)] bg-[rgba(9,45,53,0.62)] p-1">
              {(['all', 'personal', 'shared'] as const).map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer ${
                    filter === item
                      ? 'bg-[rgba(232,196,154,0.18)] text-[#E8C49A]'
                      : 'text-[#A9C0C2] hover:text-[#F5F0E8]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visibleWorkspaces.length === 0 ? (
          <div className="mm-card px-6 py-14 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(232,196,154,0.25)] bg-[rgba(232,196,154,0.10)] text-[#E8C49A]">
              <FolderKanban className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#F5F0E8]">
              {workspaces.length ? 'No matching workspaces' : 'Start your first workspace'}
            </h3>
            <p className="mx-auto max-w-md text-xs text-[#A9C0C2] leading-relaxed">
              {workspaces.length
                ? 'Try another search term or switch the access filter.'
                : 'Create a workspace to bring road scenarios, simulation runs, and engineering reports together.'}
            </p>
            <button
              onClick={
                workspaces.length
                  ? () => {
                      setQuery('');
                      setFilter('all');
                    }
                  : openCreate
              }
              className="mm-btn-primary mt-2"
            >
              <span>{workspaces.length ? 'Clear Filters' : 'Create First Workspace'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {visibleWorkspaces.map(({ workspace: ws, role }, index) => {
              const active = activeWorkspace?.id === ws.id;
              const accent = accents[index % accents.length];
              const wsStatus = statusOf(ws);
              const countItems = [
                { label: 'Projects', value: ws.projectCount || 0 },
                { label: 'Scenarios', value: ws.scenarioCount || 0 },
                { label: 'Runs', value: ws.runCount || 0 },
              ];
              return (
                <article
                  key={ws.id}
                  className={`relative flex flex-col overflow-hidden mm-card transition-all duration-200 hover:-translate-y-0.5 ${
                    active ? 'border-[rgba(232,196,154,0.58)]' : ''
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${accent.glow}`}
                  />
                  <div className="relative flex flex-1 flex-col p-5 gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-xs text-[#A9C0C2] truncate">
                        {ws.category || 'Road safety study'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#A9C0C2] shrink-0">
                        {ws.visibility === 'shared' ? (
                          <Globe2 className="h-3.5 w-3.5 text-[#E8B8A5]" />
                        ) : (
                          <LockKeyhole className="h-3.5 w-3.5 text-[#A9C0C2]" />
                        )}
                        <span className="capitalize">{ws.visibility}</span>
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-semibold leading-snug text-[#F5F0E8]">
                        {ws.name}
                      </h3>
                      <p className="line-clamp-2 min-h-[36px] text-xs leading-relaxed text-[#A9C0C2]">
                        {ws.description ||
                          'An independent road-safety engineering study. Add a description to capture its focus.'}
                      </p>
                      <div
                        className="text-xs font-medium pt-0.5"
                        style={{ color: wsStatus.color }}
                      >
                        {wsStatus.label}
                        {active && <span className="text-[#A9C0C2] font-normal"> · Currently open</span>}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-[rgba(160,195,190,0.16)] mm-surface-inset py-3">
                      {countItems.map((item) => (
                        <div key={item.label} className="px-2 text-center">
                          <div className="font-display text-lg font-semibold tabular-nums text-[#F5F0E8] leading-tight">
                            {item.value}
                          </div>
                          <div className="text-[11px] text-[#A9C0C2]">{item.label}</div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <div className="min-w-0 space-y-0.5 text-[11px] text-[#A9C0C2]">
                        <div className="truncate">
                          {ws.ownerName || 'Workspace owner'} ·{' '}
                          <span className="capitalize text-[#E8C49A]">{role}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 font-mono-num">
                          <CalendarDays className="h-3 w-3" />
                          <span>{formatWorkspaceDate(ws.updatedAt)}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {role === 'owner' && (
                          <>
                            <button
                              onClick={() => openEdit(ws)}
                              className="mm-btn-icon"
                              title="Edit workspace"
                              aria-label={`Edit ${ws.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                requestConfirm({
                                  title: `Delete "${ws.name}"?`,
                                  description:
                                    'This removes the workspace and its associated records from your current storage.',
                                  confirmLabel: 'Delete Workspace',
                                  danger: true,
                                  onConfirm: () => deleteWorkspace(ws.id),
                                })
                              }
                              className="mm-btn-icon hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                              title="Delete workspace"
                              aria-label={`Delete ${ws.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {
                            selectWorkspace(ws.id);
                            navigate('/workspace/overview');
                          }}
                          className="mm-btn-primary py-2 px-3.5"
                        >
                          <span>{active ? 'Open' : 'Enter'}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <RecentActivity items={workspaces} activity={activity} />

      <div className="flex flex-col gap-1 border-t border-[rgba(160,195,190,0.16)] pt-4 text-[11px] text-[#A9C0C2] sm:flex-row sm:items-center sm:justify-between">
        <span>
          {isDemo
            ? 'Demo mode active — changes are saved locally in this browser.'
            : 'Cloud mode active — workspace records are synced with Firestore.'}
        </span>
        <span>ManeuverMargin Workspace Directory</span>
      </div>
    </div>
  );
}
