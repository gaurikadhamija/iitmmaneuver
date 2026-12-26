import { Download, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  exportComprehensivePDF,
  exportInterventionPDF,
  exportProjectSummaryPDF,
  exportSimulationRunsCSV,
} from '../../utils/exportReports';
import { TiltCard } from '../visuals';
import { PageHeader, EmptyPanel, formatWorkspaceDate } from '../ui';

export function ReportsPage() {
  const {
    isDemo,
    activeWorkspace,
    activeRole,
    projects,
    scenarios,
    runs,
    experiments,
    reports,
    logReport,
    deleteReport,
  } = useWorkspace();

  const canEdit = activeRole === 'owner' || activeRole === 'editor';

  if (!activeWorkspace) {
    return (
      <EmptyPanel
        title="No workspace selected"
        description="Select a workspace to generate downloadable PDF and CSV engineering reports."
        icon={<FileText className="w-5 h-5" />}
      />
    );
  }

  const handleFullPdf = async () => {
    exportComprehensivePDF(
      activeWorkspace,
      projects,
      scenarios,
      runs,
      experiments,
      isDemo
    );
    await logReport({
      title: `${activeWorkspace.name} — Full Study Report`,
      format: 'pdf',
      scope: 'workspace',
      summary: `Included ${projects.length} projects, ${scenarios.length} scenarios, ${runs.length} runs, and ${experiments.length} intervention comparisons.`,
    });
  };

  const handleSummaryPdf = async () => {
    exportProjectSummaryPDF(activeWorkspace, projects, scenarios, runs);
    await logReport({
      title: `${activeWorkspace.name} — Executive Summary`,
      format: 'pdf',
      scope: 'workspace',
      summary: `Summary of ${projects.length} projects and ${runs.length} simulation runs.`,
    });
  };

  const handleRunsCsv = async () => {
    exportSimulationRunsCSV(runs, activeWorkspace.name);
    await logReport({
      title: `${activeWorkspace.name} — Simulation Runs CSV`,
      format: 'csv',
      scope: 'workspace',
      summary: `Tabular export of ${runs.length} simulation records.`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`Reports & Exports · ${activeWorkspace.name}`}
        title="Engineering Reports"
        description="Generate polished PDF briefings and spreadsheet CSV exports directly from your workspace data."
      />

      {/* Export Generator Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <TiltCard className="mm-card p-6 flex flex-col justify-between gap-5" max={3}>
          <div className="space-y-3">
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[rgba(232,196,154,0.14)] border border-[rgba(232,196,154,0.28)] text-[#E8C49A]">
              <FileText className="w-5 h-5" />
            </span>
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Full Engineering Report (PDF)
            </h2>
            <p className="text-xs text-[#A9C0C2] leading-relaxed">
              Comprehensive study report with counts, run results, intervention comparison bars, and model limitations.
            </p>
          </div>
          <button onClick={handleFullPdf} className="mm-btn-primary w-full py-2.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download Full PDF</span>
          </button>
        </TiltCard>

        <TiltCard className="mm-card p-6 flex flex-col justify-between gap-5" max={3}>
          <div className="space-y-3">
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[rgba(232,184,165,0.14)] border border-[rgba(232,184,165,0.28)] text-[#E8B8A5]">
              <FileText className="w-5 h-5" />
            </span>
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Workspace Summary (PDF)
            </h2>
            <p className="text-xs text-[#A9C0C2] leading-relaxed">
              A concise one-page executive briefing covering active projects, scenarios, and recent simulation outcomes.
            </p>
          </div>
          <button onClick={handleSummaryPdf} className="mm-btn-secondary w-full py-2.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download Summary PDF</span>
          </button>
        </TiltCard>

        <TiltCard className="mm-card p-6 flex flex-col justify-between gap-5" max={3}>
          <div className="space-y-3">
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[rgba(169,197,160,0.14)] border border-[rgba(169,197,160,0.28)] text-[#A9C5A0]">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Simulation Data Table (CSV)
            </h2>
            <p className="text-xs text-[#A9C0C2] leading-relaxed">
              Export all {runs.length} recorded simulation run{runs.length === 1 ? '' : 's'} with inputs and calculated safety metrics.
            </p>
          </div>
          <button
            onClick={handleRunsCsv}
            disabled={runs.length === 0}
            className="mm-btn-secondary w-full py-2.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Runs CSV</span>
          </button>
        </TiltCard>
      </div>

      {/* Individual Intervention PDFs */}
      {experiments.length > 0 && (
        <section className="mm-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(160,195,190,0.16)]">
            <h2 className="font-display text-sm font-semibold text-[#F5F0E8]">
              Intervention Comparison Reports
            </h2>
          </div>
          <div className="divide-y divide-[rgba(160,195,190,0.12)]">
            {experiments.map((exp) => (
              <div
                key={exp.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="text-[#F5F0E8] font-medium">{exp.name}</div>
                  <div className="font-mono-num text-[11px] text-[#A9C0C2]">
                    Feasible {exp.comparisonResults.baselineFeasiblePct}% →{' '}
                    <span className="text-[#A9C5A0]">
                      {exp.comparisonResults.modifiedFeasiblePct}%
                    </span>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    exportInterventionPDF(activeWorkspace, exp);
                    await logReport({
                      title: `${exp.name} (PDF)`,
                      format: 'pdf',
                      scope: 'intervention',
                      summary: `Intervention comparison report exported.`,
                    });
                  }}
                  className="mm-btn-secondary py-1.5 px-3"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Export History Log */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
          Export Log
        </h2>
        {reports.length === 0 ? (
          <EmptyPanel
            title="No exports logged yet"
            description="Generated PDF and CSV reports will be tracked here for workspace auditability."
          />
        ) : (
          <div className="mm-card overflow-hidden divide-y divide-[rgba(160,195,190,0.12)]">
            {reports.map((r) => (
              <div
                key={r.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="text-[#F5F0E8] font-medium truncate">{r.title}</div>
                  <div className="text-[11px] text-[#A9C0C2] font-mono-num">
                    {r.format.toUpperCase()} · {r.scope} · {formatWorkspaceDate(r.createdAt)}
                  </div>
                </div>
                {canEdit && (
                  <button
                    onClick={() => deleteReport(r.id)}
                    className="mm-btn-icon p-1.5 hover:text-[#D9A6A0] hover:border-[rgba(217,166,160,0.45)]"
                    title="Remove log entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
