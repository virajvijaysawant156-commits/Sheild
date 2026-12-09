import React, { useState } from 'react';
import { BellRing, Edit2, Plus, Star, Trash2, Users } from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { TrustedContact } from '../types/shield';
import { formatTimeAgo } from '../utils/geo';

export const TrustedContactsView: React.FC = () => {
  const {
    state,
    addTrustedContact,
    updateTrustedContact,
    deleteTrustedContact,
    setPrimaryContact,
  } = useShield();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRelationship('');
    setPhone('');
    setIsPrimary(false);
    setError(null);
  };

  const handleEdit = (contact: TrustedContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setRelationship(contact.relationship);
    setPhone(contact.phone);
    setIsPrimary(contact.isPrimary);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter a valid contact name.');
      return;
    }
    if (relationship.trim().length < 2) {
      setError('Please enter the relationship (e.g., Mother, Sister, Friend).');
      return;
    }
    if (phone.trim().length < 6) {
      setError('Please enter a valid phone number.');
      return;
    }

    if (editingId) {
      updateTrustedContact(editingId, {
        name: name.trim(),
        relationship: relationship.trim(),
        phone: phone.trim(),
        isPrimary,
      });
    } else {
      addTrustedContact({
        name: name.trim(),
        relationship: relationship.trim(),
        phone: phone.trim(),
        isPrimary,
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <p className="text-xs font-medium text-violet-300">
          Emergency Circle · Simulated Notification Recipients
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-50">Trusted Emergency Contacts</h1>
        <p className="mt-1 text-xs text-slate-400">
          When SOS is triggered, S.H.I.E.L.D. displays simulated alerts sent to these contacts. No
          real SMS messages or phone calls are made.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6 lg:col-span-5"
        >
          <h2 className="text-base font-semibold text-slate-100">
            {editingId ? 'Edit Trusted Contact' : 'Add Trusted Contact'}
          </h2>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Meenakshi Iyer"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Relationship</label>
            <input
              type="text"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              placeholder="e.g., Mother, Sister, Roommate, Mentor"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., +91 98450-12345"
              className="font-mono-tabular w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            <span>Set as Primary Emergency Contact</span>
          </label>

          <div className="flex gap-2.5">
            <button
              type="submit"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
            >
              <Plus className="h-4 w-4" />
              {editingId ? 'Save Changes' : 'Add Contact'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Contact List */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-400" />
                <h2 className="text-base font-semibold text-slate-100">
                  Configured Contacts ({state.contacts.length})
                </h2>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-800/80">
              {state.contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-100">{contact.name}</p>
                      {contact.isPrimary && (
                        <span className="text-xs font-semibold text-amber-400">
                          Primary Contact
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {contact.relationship} ·{' '}
                      <span className="font-mono-tabular text-slate-300">{contact.phone}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!contact.isPrimary && (
                      <button
                        type="button"
                        onClick={() => setPrimaryContact(contact.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-amber-500/50 hover:text-amber-300"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Make Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEdit(contact)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTrustedContact(contact.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-500/30 bg-red-950/20 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {state.contacts.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  No trusted contacts added yet. Add at least one family member or friend.
                </p>
              )}
            </div>
          </div>

          {/* Notification Activity */}
          <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-100">
                Simulated Notification Activity
              </h2>
            </div>

            <div className="mt-4 divide-y divide-slate-800/80">
              {state.notifications.slice(0, 8).map((ntf) => (
                <div key={ntf.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-100">
                      {ntf.contactName} ({ntf.relationship})
                    </span>
                    <span className="font-semibold text-emerald-400">{ntf.status}</span>
                  </div>
                  <p className="mt-1 text-slate-400">{ntf.messagePreview}</p>
                  <p className="font-mono-tabular mt-1 text-slate-500">
                    Incident: {ntf.incidentId} · {formatTimeAgo(ntf.sentAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
