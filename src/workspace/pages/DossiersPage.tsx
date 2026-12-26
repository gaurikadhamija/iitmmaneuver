import { useState } from 'react';
import { Plus, Pencil, Trash2, Download, X, Check, BookOpen } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { DossierRecord } from '../../firebase/types';
import { DOSSIERS } from '../../data/scenarios';
import { exportDossierPDF } from '../../utils/exportReports';
import { PageHeader, EmptyPanel, formatWorkspaceDate } from '../ui';

export function DossiersPage() {
  const {
    isDemo,
    activeWorkspace,
    activeRole,
    projects,
    scenarios,
    runs,
    dossiers,
    createDossier,
    updateDossier,
    deleteDossier,
    logReport,
    requestConfirm,
  } = useWorkspace();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<DossierRecord | null>(null);
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [summary, setSummary] = useState('');
  const [assumptions, setAssumptions] = useState(
    '2D planar point-mass two-wheeler; friction-circle coupling ((ax/μg)² + (ay/μg)² ≤ 1); lateral lean capped at 0.78·μ·g.'
  );
  const [parameterSources, setParameterSources] = useState('');
  const [limitations, setLimitations] = useState(
    'Does not capture ABS modulation, pillion load transfer, or localized oil/gravel patches. Validate with site measurements prior to implementation.'
  );
  const [linkedScenarioIds, setLinkedScenarioIds] = useState<string[]>([]);
  const [linkedRunIds, setLinkedRunIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setProjectId(projects[0]?.id || '');
    setSummary('');
    setAssumptions(
      '2D planar point-mass two-wheeler; friction-circle coupling ((ax/μg)² + (ay/μg)² ≤ 1); lateral lean capped at 0.78·μ·g.'
    );
    setParameterSources('');
    setLimitations(
      'Does not capture ABS modulation, pillion load transfer, or localized oil/gravel patches. Validate with site measurements prior to implementation.'
    );
    setLinkedScenarioIds([]);
    setLinkedRunIds([]);
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (d: DossierRecord) => {
    setEditing(d);
    setTitle(d.title);
    setProjectId(d.projectId || '');
    setSummary(d.summary);
    setAssumptions(d.assumptions);
    setParameterSources(d.parameterSources);
    setLimitations(d.limitations);
    setLinkedScenarioIds([...d.linkedScenarioIds]);
    setLinkedRunIds([...d.linkedRunIds]);
    setFormError(null);
    setShowForm(true);
  };

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Dossier title is required.');
      return;
    }
    const payload = {
      projectId: projectId || undefined,
      title,
      summary,
      assumptions,
      parameterSources,
      limitations,
      linkedScenarioIds,
      linkedRunIds,
    };
    if (editing) {
      await updateDossier(editing.id, payload);
    } else {
      await createDossier(payload);
    }
    setShowForm(false);
    setEditing(null);
  };

  const handleExportPDF = async (d: DossierRecord) => {
    if (!activeWorkspace) return;
    exportDossierPDF(activeWorkspace, d, scenarios, runs, isDemo);
    await logReport({
      projectId: d.projectId,
      title: `${d.title} (Dossier PDF)`,
      format: 'pdf',
      scope: 'dossier',
      summary: d.summary.slice(0, 200),
    });
  };

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Dossiers · Engineering Memos & Method Documentation"
        title="Research Dossiers"
        description="Document assumptions, parameter sources, and model limitations alongside linked scenarios and simulation runs."
        actions={
          canEdit &&
          activeWorkspace && (
            <button onClick={openCreate} className="mm-btn-primary px-5 py-2.5">
              <Plus className="w-4 h-4" />
              <span>New Dossier</span>
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="mm-card-solid p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#F5F0E8]">
              {editing ? `Edit Dossier — ${editing.title}` : 'Create Research Dossier'}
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
              <span className="text-xs font-medium text-[#A9C0C2]">Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="North Gate Crossing Technical Assessment"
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
              <span className="text-xs font-medium text-[#A9C0C2]">Executive summary</span>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="mm-input resize-y"
              />
            </label>
            <label className="space-y-1.5 block md:col-span-3">
              <span className="text-xs font-medium text-[#A9C0C2]">
                Engineering assumptions
              </span>
              <textarea
                rows={2}
                value={assumptions}
                onChange={(e) => setAssumptions(e.target.value)}
                className="mm-input resize-y"
              />
            </label>
            <label className="space-y-1.5 block md:col-span-3">
              <span className="text-xs font-medium text-[#A9C0C2]">Parameter sources</span>
              <textarea
                rows={2}
                value={parameterSources}
                onChange={(e) => setParameterSources(e.target.value)}
                placeholder="e.g. Site speed survey, IRC geometric guidelines, or illustrative demo inputs"
                className="mm-input resize-y"
              />
            </label>
            <label className="space-y-1.5 block md:col-span-3">
              <span className="text-xs font-medium text-[#A9C0C2]">Limitations</span>
              <textarea
                rows={2}
                value={limitations}
                onChange={(e) => setLimitations(e.target.value)}
                className="mm-input resize-y"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#A9C0C2]">Link scenarios</div>
              <div className="max-h-36 overflow-y-auto mm-surface-inset p-3 space-y-2 text-xs">
                {scenarios.length === 0 ? (
                  <span className="text-[#A9C0C2]">No scenarios available</span>
                ) : (
                  scenarios.map((s) => (
                    <label
                      key={s.id}
                      className="flex items-center gap-2 cursor-pointer text-[#F5F0E8]"
                    >
                      <input
                        type="checkbox"
                        checked={linkedScenarioIds.includes(s.id)}
                        onChange={() =>
                          toggleId(linkedScenarioIds, s.id, setLinkedScenarioIds)
                        }
                      />
                      <span className="truncate">{s.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#A9C0C2]">
                Link simulation runs
              </div>
              <div className="max-h-36 overflow-y-auto mm-surface-inset p-3 space-y-2 text-xs">
                {runs.length === 0 ? (
                  <span className="text-[#A9C0C2]">No simulation runs available</span>
                ) : (
                  runs.map((r) => (
                    <label
                      key={r.id}
                      className="flex items-center gap-2 cursor-pointer text-[#F5F0E8]"
                    >
                      <input
                        type="checkbox"
                        checked={linkedRunIds.includes(r.id)}
                        onChange={() => toggleId(linkedRunIds, r.id, setLinkedRunIds)}
                      />
                      <span className="truncate">{r.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button type="submit" className="mm-btn-primary px-5">
              <Check className="w-3.5 h-3.5" />
              <span>{editing ? 'Update Dossier' : 'Create Dossier'}</span>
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

      {/* Workspace Dossiers */}
      {dossiers.length === 0 ? (
        <EmptyPanel
          title="No research dossiers recorded yet"
          description="Create a dossier to tie together projects, scenarios, simulation runs, engineering assumptions, and limitations."
          icon={<BookOpen className="w-5 h-5" />}
          action={
            canEdit &&
            activeWorkspace && (
              <button onClick={openCreate} className="mm-btn-primary">
                Create First Dossier
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {dossiers.map((d) => {
            const prj = projects.find((p) => p.id === d.projectId);
            return (
              <article key={d.id} className="mm-card p-6 md:p-7 space-y-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs text-[#A9C0C2] font-mono-num">
                      {prj ? `${prj.title} · ` : ''}
                      {d.linkedScenarioIds.length} scenarios · {d.linkedRunIds.length} runs · Updated {formatWorkspaceDate(d.updatedAt)}
                    </div>
                    <h2 className="font-display text-xl font-semibold text-[#F5F0E8]">
                      {d.title}
                    </h2>
                    <p className="text-sm text-[#F5F0E8]/85 max-w-[72ch] leading-relaxed">
                      {d.summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleExportPDF(d)}
                      className="mm-btn-primary py-2 px-3.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export PDF</span>
                    </button>
                    {canEdit && (
                      <>
                        <button
                          onClick={() => openEdit(d)}
                          className="mm-btn-icon"
                          title="Edit dossier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            requestConfirm({
                              title: `Delete "${d.title}"?`,
                              description: 'This removes the engineering dossier.',
                              confirmLabel: 'Delete Dossier',
                              danger: true,
                              onConfirm: () => deleteDossier(d.id),
                            })
                          }
                          className="mm-btn-icon hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                          title="Delete dossier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5 border-t border-[rgba(160,195,190,0.16)] text-xs">
                  <div className="space-y-1.5">
                    <div className="text-[#E8C49A] font-semibold">Assumptions</div>
                    <p className="text-[#A9C0C2] leading-relaxed">{d.assumptions}</p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[#E8B8A5] font-semibold">Parameter Sources</div>
                    <p className="text-[#A9C0C2] leading-relaxed">
                      {d.parameterSources || 'Model defaults & workspace inputs.'}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[#D9A6A0] font-semibold">Limitations</div>
                    <p className="text-[#A9C0C2] leading-relaxed">{d.limitations}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Core Physics Reference Equations */}
      <section className="pt-2 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
          Core Model Reference Equations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOSSIERS.slice(0, 6).map((ref) => (
            <div key={ref.id} className="mm-card p-5 space-y-2.5">
              <div className="text-[11px] font-medium text-[#E8C49A]">
                {ref.index}. {ref.title}
              </div>
              <div className="mm-surface-inset px-3 py-2 font-mono-num text-xs text-[#F5F0E8]">
                {ref.equation}
              </div>
              <p className="text-xs text-[#A9C0C2] leading-relaxed">{ref.equationNote}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
