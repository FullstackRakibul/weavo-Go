import React, { useState } from 'react';
import { CheckCircle2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { MailCategory, MailPriority, MaskingProfile } from '../types/mail';

interface MaskingProfilesViewProps {
  profiles: MaskingProfile[];
  onProfileCreated: (profile: MaskingProfile) => void;
  onProfileDeleted: (id: string) => void;
  onUseInWorkbench: (profileId: string) => void;
}

export const MaskingProfilesView: React.FC<MaskingProfilesViewProps> = ({
  profiles,
  onProfileCreated,
  onProfileDeleted,
  onUseInWorkbench,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [maskedAddress, setMaskedAddress] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [smtpAuthUser, setSmtpAuthUser] = useState('smtp-relay@hameemgroup.com');
  const [defaultPriority, setDefaultPriority] = useState<MailPriority>('Normal');
  const [category, setCategory] = useState<MailCategory>('Notification');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          displayName,
          maskedAddress,
          replyTo,
          smtpAuthUser,
          defaultPriority,
          category,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to create masking profile.');
        setSubmitting(false);
        return;
      }
      onProfileCreated(data);
      setName('');
      setDisplayName('');
      setMaskedAddress('');
      setReplyTo('');
      setNotes('');
      setShowForm(false);
    } catch {
      setError('Failed to reach server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/profiles/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onProfileDeleted(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Sender Masking Profiles</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Decouple public <span className="font-mono text-slate-700">noreply@domain.com</span>{' '}
            sender identities from your internal SMTP relay authentication credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'New Masking Profile'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">Create Sender Masking Identity</h3>
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Profile Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Payroll Alerts"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Inbox Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ha-Meem Payroll Desk"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Masked From Email
              </label>
              <input
                type="email"
                required
                value={maskedAddress}
                onChange={(e) => setMaskedAddress(e.target.value)}
                placeholder="noreply@domain.com"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reply-To Email</label>
              <input
                type="email"
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
                placeholder="payroll.support@domain.com"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                SMTP Relay Account
              </label>
              <input
                type="email"
                value={smtpAuthUser}
                onChange={(e) => setSmtpAuthUser(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select
                  value={defaultPriority}
                  onChange={(e) => setDefaultPriority(e.target.value as MailPriority)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Normal">Normal</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MailCategory)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="Important">Important</option>
                  <option value="Notification">Notification</option>
                  <option value="Compliance">Compliance</option>
                  <option value="Transactional">Transactional</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Usage Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Intended service or notification workflow"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{profile.name}</h3>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                    <span>{profile.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.defaultPriority} Priority</span>
                    {profile.isDefault && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-700 font-medium">Default Profile</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-emerald-700 font-medium shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Domain Verified</span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">From:</span>
                  <span className="text-slate-900 truncate">
                    &quot;{profile.displayName}&quot; &lt;{profile.maskedAddress}&gt;
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Reply-To:</span>
                  <span className="text-slate-700 truncate">{profile.replyTo}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">SMTP Auth:</span>
                  <span className="text-slate-600 truncate">{profile.smtpAuthUser}</span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{profile.notes}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-xs font-mono text-slate-400">profileId: {profile.id}</span>
              <div className="flex items-center gap-2">
                {!profile.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleDelete(profile.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                    aria-label={`Delete ${profile.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUseInWorkbench(profile.id)}
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                >
                  Test in Workbench
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Engineering Guidance on MailKit Masking */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <span>How .NET MailKit Achieves Reliable Sender Masking</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Legacy <span className="font-mono text-slate-800">System.Net.Mail.SmtpClient</span> often
          rejects or overwrites masked <span className="font-mono text-slate-800">From</span>{' '}
          addresses on Microsoft 365 / Exchange and Google Workspace relays. Our{' '}
          <span className="font-mono text-slate-800">MailKitSmtpSender.cs</span> sets{' '}
          <span className="font-mono text-slate-800">message.From</span> to your masked address (e.g.{' '}
          <span className="font-mono text-slate-800">noreply@domain.com</span>), sets{' '}
          <span className="font-mono text-slate-800">message.Sender</span> to the authenticated SMTP
          relay account, and enforces an <span className="font-mono text-slate-800">AllowedMaskingDomains</span>{' '}
          guard so internal services can never spoof external domains.
        </p>
      </div>
    </div>
  );
};
