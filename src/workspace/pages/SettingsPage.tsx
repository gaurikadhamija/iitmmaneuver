import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, UserPlus, Trash2, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { formatReadableError } from '../../firebase/config';
import { WorkspaceRole } from '../../firebase/types';
import { PageHeader } from '../ui';

export function SettingsPage() {
  const {
    user,
    profile,
    updateUserDisplayName,
    changeUserPassword,
    deleteUserAccount,
  } = useAuth();
  const {
    isDemo,
    resetDemoData,
    activeWorkspace,
    activeRole,
    updateWorkspace,
    members,
    inviteMember,
    updateMemberRole,
    removeMember,
    notify,
    requestConfirm,
  } = useWorkspace();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [newPassword, setNewPassword] = useState('');
  const [wsName, setWsName] = useState(activeWorkspace?.name || '');
  const [wsDesc, setWsDesc] = useState(activeWorkspace?.description || '');
  const [wsVis, setWsVis] = useState<'private' | 'shared'>(
    activeWorkspace?.visibility || 'private'
  );
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'editor' | 'viewer'>('editor');

  const isOwner = activeRole === 'owner';

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        kicker="Settings"
        title="Workspace & Account Settings"
        description="Manage workspace configuration, team permissions, local demo storage, and account security."
      />

      {/* Active Workspace Settings */}
      {activeWorkspace && (
        <section className="mm-card p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Active Workspace — {activeWorkspace.name}
            </h2>
            <p className="text-xs text-[#A9C0C2] mt-0.5">
              Update metadata and visibility settings for this engineering space.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Workspace name</span>
              <input
                type="text"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                disabled={!isOwner}
                className="mm-input"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#A9C0C2]">Visibility</span>
              <select
                value={wsVis}
                onChange={(e) => setWsVis(e.target.value as 'private' | 'shared')}
                disabled={!isOwner}
                className="mm-input"
              >
                <option value="private">Private</option>
                <option value="shared">Shared</option>
              </select>
            </label>
            <label className="space-y-1.5 block md:col-span-2">
              <span className="text-xs font-medium text-[#A9C0C2]">Description</span>
              <textarea
                rows={2}
                value={wsDesc}
                onChange={(e) => setWsDesc(e.target.value)}
                disabled={!isOwner}
                className="mm-input resize-y"
              />
            </label>
          </div>
          {isOwner && (
            <button
              onClick={() =>
                updateWorkspace(activeWorkspace.id, {
                  name: wsName,
                  description: wsDesc,
                  visibility: wsVis,
                })
              }
              className="mm-btn-primary px-5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Workspace Settings</span>
            </button>
          )}
        </section>
      )}

      {/* Team Members */}
      {activeWorkspace && (
        <section className="mm-card p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
              Team Members{' '}
              <span className="font-mono-num text-sm font-normal text-[#A9C0C2]">
                ({members.length})
              </span>
            </h2>
            <p className="text-xs text-[#A9C0C2] mt-0.5">
              Control who can edit scenarios, record runs, and view engineering memos.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {members.map((m) => (
              <div
                key={m.id}
                className="mm-surface-inset p-4 flex flex-wrap items-center gap-3 text-xs"
              >
                <div className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center font-display font-semibold text-[#092D35] bg-gradient-to-br from-[#E8C49A] to-[#E8B8A5]">
                  {(m.displayName || '?')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[#F5F0E8] font-medium truncate">
                    {m.displayName}
                  </div>
                  <div className="text-[11px] text-[#A9C0C2] truncate">
                    {m.email || m.userId}
                  </div>
                  {m.status === 'pending' && (
                    <div className="text-[11px] text-[#E8C49A]">Invite pending</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {isOwner && !isDemo && m.role !== 'owner' ? (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) =>
                          updateMemberRole(m.id, e.target.value as WorkspaceRole)
                        }
                        className="mm-input py-1.5 px-2.5 text-xs w-auto"
                      >
                        <option value="editor">Editor</option>
                        <option value="viewer">Viewer</option>
                      </select>
                      <button
                        onClick={() => removeMember(m.id)}
                        className="mm-btn-icon p-1.5 hover:text-[#D9A6A0]"
                        title="Remove member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <span className="capitalize text-xs font-medium text-[#E8C49A]">
                      {m.role}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {!isDemo && isOwner && (
            <div className="pt-4 border-t border-[rgba(160,195,190,0.16)] flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@domain.edu"
                className="mm-input flex-1 py-2 text-xs"
              />
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as 'editor' | 'viewer')
                }
                className="mm-input sm:w-32 py-2 text-xs"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                onClick={async () => {
                  if (!inviteEmail.includes('@')) {
                    notify('Enter a valid email address.', 'error');
                    return;
                  }
                  await inviteMember(inviteEmail, inviteRole);
                  setInviteEmail('');
                }}
                className="mm-btn-secondary"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#E8C49A]" />
                <span>Invite</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Demo Controls or User Account Settings */}
      {isDemo ? (
        <section className="mm-card p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
            Demo Mode Local Storage
          </h2>
          <p className="text-xs text-[#A9C0C2] leading-relaxed max-w-xl">
            All changes made in Demo Mode are persisted locally inside your browser and
            do not modify production Firestore data.
          </p>
          <div className="pt-1">
            <button
              onClick={() =>
                requestConfirm({
                  title: 'Reset Demo Workspace?',
                  description:
                    'Restores Campus Road Safety Study back to its initial sample projects, scenarios, and solver runs.',
                  confirmLabel: 'Reset Data',
                  onConfirm: () => resetDemoData(),
                })
              }
              className="mm-btn-secondary"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#E8C49A]" />
              <span>Reset Campus Demo Data</span>
            </button>
          </div>
        </section>
      ) : (
        user && (
          <>
            <section className="mm-card p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
                User Profile ({user.email})
              </h2>
              <label className="block space-y-1.5 max-w-md">
                <span className="text-xs font-medium text-[#A9C0C2]">Display name</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mm-input"
                />
              </label>
              <button
                onClick={async () => {
                  try {
                    await updateUserDisplayName(displayName);
                    notify('Display name updated.');
                  } catch (err) {
                    notify(formatReadableError(err), 'error');
                  }
                }}
                className="mm-btn-primary"
              >
                Save Profile
              </button>
            </section>

            <section className="mm-card p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#F5F0E8]">
                Security &amp; Account
              </h2>
              <div className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="mm-input flex-1 py-2 text-xs"
                />
                <button
                  onClick={async () => {
                    if (newPassword.length < 6) {
                      notify('Password must be at least 6 characters.', 'error');
                      return;
                    }
                    try {
                      await changeUserPassword(newPassword);
                      setNewPassword('');
                      notify('Password updated.');
                    } catch (err) {
                      notify(formatReadableError(err), 'error');
                    }
                  }}
                  className="mm-btn-secondary"
                >
                  Update Password
                </button>
              </div>
              <div className="pt-4 border-t border-[rgba(160,195,190,0.16)]">
                <button
                  onClick={() =>
                    requestConfirm({
                      title: 'Delete your account?',
                      description:
                        'Permanently deletes your Firebase Authentication account and profile record.',
                      confirmLabel: 'Delete Account',
                      danger: true,
                      onConfirm: async () => {
                        try {
                          await deleteUserAccount();
                          navigate('/');
                        } catch (err) {
                          notify(formatReadableError(err), 'error');
                        }
                      },
                    })
                  }
                  className="mm-btn-danger"
                >
                  Delete Account
                </button>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
