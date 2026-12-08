'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Lock,
  Pencil,
  Printer,
} from 'lucide-react';
import type { EventRecord, Role, User } from '@/lib/types';
import {
  APPROVAL_ROLES,
  ROLE_META,
  STATUS_META,
  canConvenerEditEvent,
  canRoleReviewEvent,
} from '@/lib/workflow';

interface ProformaDetailViewProps {
  event: EventRecord;
  currentUser: User;
  onBack: () => void;
  onEdit: (event: EventRecord) => void;
  onUpdated: (event: EventRecord) => void;
}

function Field({
  label,
  value,
  span = '',
}: {
  label: string;
  value: React.ReactNode;
  span?: string;
}) {
  return (
    <div className={span}>
      <div className="text-[11px] font-medium text-gray-400">{label}</div>
      <div className="text-sm text-gray-900 mt-0.5">{value || '—'}</div>
    </div>
  );
}

export default function ProformaDetailView({
  event,
  currentUser,
  onBack,
  onEdit,
  onUpdated,
}: ProformaDetailViewProps) {
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEdit = canConvenerEditEvent(event, currentUser.role);
  const canReview = canRoleReviewEvent(event, currentUser.role);
  const statusMeta = STATUS_META[event.status];

  const budgetTotal = useMemo(() => {
    return event.proforma.budgetItems.reduce((sum, item) => {
      const val = parseFloat(item.estimatedAmount.replace(/,/g, ''));
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [event.proforma.budgetItems]);

  const handleDecision = async (decision: 'APPROVE' | 'REJECT') => {
    setError(null);
    if (!remark.trim()) {
      setError('Please enter a remark before approving or rejecting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/events/${event.id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, remark: remark.trim() }),
      });

      const data = (await res.json()) as { event?: EventRecord; error?: string };
      if (!res.ok || !data.event) {
        setError(data.error || 'Failed to submit decision.');
        return;
      }

      setRemark('');
      onUpdated(data.event);
    } catch {
      setError('Network error while submitting decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (iso: string) => {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const p = event.proforma;

  return (
    <div className="min-h-screen bg-[#f6f7f9] py-8 px-4 sm:px-8 print:bg-white print:p-0">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Action Bar */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 bg-white ring-1 ring-black/[0.07] px-3 py-2 rounded-xl cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-gray-400">
                {event.referenceCode}
              </span>
              <span
                className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser.role === 'CONVENER' && (
              <>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => onEdit(event)}
                    className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 ring-1 ring-amber-200 text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {event.status === 'REJECTED' ? 'Edit & Reapply' : 'Edit'}
                  </button>
                ) : (
                  <span
                    title="Editing is blocked after HOS approval unless rejected"
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 bg-white ring-1 ring-black/[0.06] px-3 py-2 rounded-xl"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Edit Locked (HOS Approved)
                  </span>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-50 text-gray-700 ring-1 ring-black/[0.08] text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Two-Column Executive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Paper Dossier */}
          <div className="lg:col-span-8 bg-white rounded-3xl ring-1 ring-black/[0.05] shadow-[0_4px_24px_rgba(0,0,0,0.03)] p-6 sm:p-10 divide-y divide-gray-100 print:ring-0 print:shadow-none print:p-0">
            {/* Document Header */}
            <div className="pb-6">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700">
                Geeta University • Event Approval Proforma
              </div>
              <h1 className="text-2xl font-semibold text-gray-900 tracking-tight mt-1">
                {p.eventTitle}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {p.schoolDepartment} • Convener: {event.convenerName}
              </p>
            </div>

            {/* Section 1: Event Details */}
            <div className="py-6 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                1. Event Details
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6">
                <Field label="Category" value={p.eventCategory} />
                <Field label="Sub Category" value={p.eventSubCategory} />
                <Field label="Mode" value={p.mode} />
                <Field label="Proposed Date(s)" value={p.proposedDates} />
                <Field
                  label="Timing"
                  value={`${p.startTime || '—'} – ${p.endTime || '—'}`}
                />
                <Field label="Duration" value={p.totalHoursDays} />
                <Field label="Venue" value={p.venue} />
                <Field
                  label="Expected Participants"
                  value={p.expectedParticipants}
                />
                <Field
                  label="Registration Fee"
                  value={
                    p.registrationFeeType === 'Paid'
                      ? `Paid (Rs. ${p.registrationFeeAmount || '0'})`
                      : 'Free'
                  }
                />
                <Field
                  label="Target Audience"
                  span="col-span-2 sm:col-span-3"
                  value={
                    p.targetAudience.length > 0
                      ? p.targetAudience.join(', ')
                      : '—'
                  }
                />
              </div>
            </div>

            {/* Section 2: Organizing Team */}
            <div className="py-6 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                2. Organizing Team
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {p.organizingTeam.map((m, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="text-[11px] font-medium text-gray-400">
                      {m.role}
                    </span>
                    <span className="text-sm font-medium text-gray-900">
                      {m.name || '—'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {m.departmentDesignation || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Objectives & Outcomes */}
            <div className="py-6 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                3. Objectives &amp; Expected Outcomes
              </h2>
              <Field
                label="Objectives"
                value={
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {p.objectives || '—'}
                  </p>
                }
              />
              <Field
                label="Expected Outcomes / Deliverables"
                value={
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {p.expectedOutcomes || '—'}
                  </p>
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <Field label="SDG Link" value={p.sdgLink} />
                <Field label="SDG No.(s)" value={p.sdgNumbers} />
                <Field label="SDG Title" value={p.sdgTitle} />
              </div>
            </div>

            {/* Section 4: Budget Estimate */}
            <div className="py-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  4. Budget Estimate
                </h2>
                <span className="text-sm font-semibold text-gray-900">
                  Total: Rs. {budgetTotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {p.budgetItems
                  .filter((b) => b.budgetHead || b.estimatedAmount)
                  .map((b, idx) => (
                    <div
                      key={idx}
                      className="py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <div className="font-medium text-gray-900">
                          {b.budgetHead || '—'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {b.sourceOfFunding || '—'}
                          {b.remarks ? ` • ${b.remarks}` : ''}
                        </div>
                      </div>
                      <div className="font-medium text-gray-900 shrink-0">
                        Rs. {b.estimatedAmount || '0'}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Section 5 & 6: Speakers & Collaboration */}
            <div className="py-6 space-y-6">
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  5. Resource Persons / Speakers / Judges
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {p.resourcePersons.map((rp, idx) => (
                    <div key={idx}>
                      <div className="text-sm font-medium text-gray-900">
                        {rp.name || '—'}{' '}
                        {rp.role && (
                          <span className="text-xs font-normal text-gray-500">
                            ({rp.role})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500">
                        {rp.designationOrganisation || '—'}
                      </div>
                      <div className="text-xs text-gray-400">
                        {rp.contactEmail || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-gray-100">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  6. Industry / External Collaboration
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field
                    label="Organisation"
                    value={p.industryOrganisation}
                  />
                  <Field
                    label="Collaboration Nature"
                    value={
                      p.collaborationNature.length > 0
                        ? p.collaborationNature.join(', ')
                        : 'NA'
                    }
                  />
                  <Field label="MoU Reference No." value={p.mouReferenceNo} />
                </div>
              </div>
            </div>

            {/* Section 7: Documentation Checklist */}
            <div className="py-6 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                7. Documentation Checklist
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {p.documentationChecklist.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 text-xs py-1"
                  >
                    <div>
                      <div className="font-medium text-gray-800">
                        {doc.document}
                      </div>
                      {doc.remarks && (
                        <div className="text-gray-400">{doc.remarks}</div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-semibold ${
                        doc.attached === 'Yes'
                          ? 'text-emerald-600'
                          : 'text-gray-400'
                      }`}
                    >
                      {doc.attached}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 8 & Declaration */}
            <div className="pt-6 space-y-6">
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  8. Venue Booking Requirement
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <Field label="Venue Required" value={p.venueRequired} />
                  <Field label="Preferred Venue" value={p.preferredVenue} />
                  <Field
                    label="Participants"
                    value={p.venueExpectedParticipants}
                  />
                  <Field label="From" value={p.venueBookingFrom} />
                  <Field label="To" value={p.venueBookingTo} />
                  <Field
                    label="Setup Requirements"
                    value={p.venueSetupRequirements}
                    span="col-span-2 sm:col-span-3"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                <div>
                  <span className="font-medium text-gray-700">Declaration:</span>{' '}
                  {p.organizerName || event.convenerName} (Signed:{' '}
                  <span className="italic">
                    {p.organizerSignature || event.convenerName}
                  </span>
                  )
                </div>
                <div>Date: {p.organizerDate || '—'}</div>
              </div>
            </div>
          </div>

          {/* Right Sticky Rail: Review Action + Approval Progress + Timeline */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-8 print:hidden">
            {/* Rejection Alert */}
            {event.status === 'REJECTED' && (
              <div className="bg-rose-50 ring-1 ring-rose-200 rounded-2xl p-5 space-y-2">
                <div className="text-xs font-semibold text-rose-900">
                  Rejected by{' '}
                  {event.rejectedByRole
                    ? ROLE_META[event.rejectedByRole].shortLabel
                    : 'Reviewer'}
                </div>
                <p className="text-xs text-rose-800">{event.rejectedRemark}</p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(event)}
                    className="mt-2 w-full inline-flex items-center justify-center gap-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-medium py-2 rounded-xl cursor-pointer transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit &amp; Reapply to HOS
                  </button>
                )}
              </div>
            )}

            {/* Reviewer Action Box */}
            {canReview && (
              <div className="bg-gray-900 text-white rounded-3xl p-6 shadow-lg space-y-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Your Decision
                  </div>
                  <h3 className="text-base font-semibold mt-0.5">
                    {ROLE_META[currentUser.role].label}
                  </h3>
                </div>

                {error && (
                  <div className="bg-rose-500/20 text-rose-100 text-xs rounded-xl px-3 py-2">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-gray-300 mb-1.5">
                    Official Remark (Required) *
                  </label>
                  <textarea
                    rows={3}
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="Add remark for approval or rejection..."
                    className="w-full rounded-xl bg-white/10 ring-1 ring-white/15 px-3 py-2 text-xs text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('REJECT')}
                    className="inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-medium py-2.5 rounded-xl cursor-pointer transition"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('APPROVE')}
                    className="inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-gray-950 text-xs font-semibold py-2.5 rounded-xl cursor-pointer transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {currentUser.role === 'VC' ? 'Final Approve' : 'Approve'}
                  </button>
                </div>
              </div>
            )}

            {/* Approval Stages */}
            <div className="bg-white rounded-3xl ring-1 ring-black/[0.05] p-6 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Section 9: Approvals
              </h3>
              <div className="space-y-4">
                {APPROVAL_ROLES.map((roleKey) => {
                  const st = event.stages[roleKey];
                  const meta = ROLE_META[roleKey];
                  const isCurrent = statusMeta.pendingRole === roleKey;
                  return (
                    <div key={roleKey} className="flex items-start gap-3">
                      <div className="mt-0.5 shrink-0">
                        {st.status === 'APPROVED' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : st.status === 'REJECTED' ? (
                          <XCircle className="w-4 h-4 text-rose-600" />
                        ) : (
                          <Clock
                            className={`w-4 h-4 ${
                              isCurrent ? 'text-amber-500' : 'text-gray-300'
                            }`}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-gray-900">
                            {meta.shortLabel}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            {formatDate(st.actionAt)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {st.reviewerName || meta.defaultTitle}
                        </div>
                        {st.remark && (
                          <p className="text-xs text-gray-700 bg-gray-50 rounded-lg px-2.5 py-1.5 mt-1.5">
                            &ldquo;{st.remark}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Activity Timeline */}
            <div className="bg-white rounded-3xl ring-1 ring-black/[0.05] p-6 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Activity Log
              </h3>
              <div className="space-y-3">
                {event.history.map((h) => (
                  <div
                    key={h.id}
                    className="border-l-2 border-gray-200 pl-3 py-0.5 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-gray-900">
                        {ROLE_META[h.actorRole as Role]?.shortLabel || h.actorRole}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {formatDateTime(h.createdAt)}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-gray-500">
                      {h.action} • Cycle #{h.cycle}
                    </div>
                    <p className="text-xs text-gray-600">{h.remark}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
