'use client';

import React, { useMemo, useState } from 'react';
import type { EventRecord, Role, User } from '@/lib/types';
import {
  APPROVAL_ROLES,
  ROLE_META,
  STATUS_META,
  canConvenerEditEvent,
  canRoleReviewEvent,
} from '@/lib/workflow';
import {
  IconArrowLeft,
  IconCheckCircle,
  IconClock,
  IconLock,
  IconPencil,
  IconPrinter,
  IconXCircle,
} from './Icons';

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
      <div className="text-[11px] font-medium text-[#787774]">{label}</div>
      <div className="text-sm text-[#111111] mt-0.5">{value || '—'}</div>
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
      setError('Connection failed while submitting decision.');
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
    <div className="min-h-dvh bg-[#FBFBFA] py-8 px-4 sm:px-8 print:bg-white print:p-0">
      <div className="max-w-6xl mx-auto space-y-6 animate-enter">
        {/* Top Action Bar */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F3437] hover:text-[#111111] bg-[#FFFFFF] border border-[#EAEAEA] hover:bg-[#F7F6F3] px-3 py-2 rounded-[6px] cursor-pointer transition-colors"
            >
              <IconArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs text-[#787774]">
                {event.referenceCode}
              </span>
              <span
                className={`text-[10px] uppercase tracking-[0.06em] font-semibold px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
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
                    className="inline-flex items-center gap-1.5 bg-[#FBF3DB] hover:bg-[#F5E9C3] text-[#956400] border border-[#EFE3BE] text-xs font-medium px-3.5 py-2 rounded-[6px] cursor-pointer transition-colors"
                  >
                    <IconPencil className="w-3.5 h-3.5" />
                    {event.status === 'REJECTED' ? 'Edit & Reapply' : 'Edit'}
                  </button>
                ) : (
                  <span
                    title="Editing is blocked after HOS approval unless rejected"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#787774] bg-[#F7F6F3] border border-[#EAEAEA] px-3 py-2 rounded-[6px]"
                  >
                    <IconLock className="w-3.5 h-3.5" />
                    Edit Locked
                  </span>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#2F3437] border border-[#EAEAEA] text-xs font-medium px-3.5 py-2 rounded-[6px] cursor-pointer transition-colors"
            >
              <IconPrinter className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Two-Column Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Paper Dossier */}
          <div className="lg:col-span-8 bg-[#FFFFFF] rounded-[8px] border border-[#EAEAEA] p-6 sm:p-10 divide-y divide-[#EAEAEA] print:border-0 print:p-0">
            <div className="pb-6">
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#787774]">
                Geeta University • Event Approval Proforma
              </div>
              <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#111111] mt-2">
                {p.eventTitle}
              </h1>
              <p className="text-sm text-[#787774] mt-1.5">
                {p.schoolDepartment} • Convener: {event.convenerName}
              </p>
            </div>

            {/* Section 1: Event Details */}
            <div className="py-6 space-y-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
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
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
                2. Organizing Team
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {p.organizingTeam.map((m, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="text-[11px] font-medium text-[#787774]">
                      {m.role}
                    </span>
                    <span className="text-sm font-medium text-[#111111]">
                      {m.name || '—'}
                    </span>
                    <span className="text-xs text-[#787774]">
                      {m.departmentDesignation || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Objectives & Outcomes */}
            <div className="py-6 space-y-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
                3. Objectives &amp; Expected Outcomes
              </h2>
              <Field
                label="Objectives"
                value={
                  <p className="text-sm text-[#2F3437] leading-relaxed whitespace-pre-wrap">
                    {p.objectives || '—'}
                  </p>
                }
              />
              <Field
                label="Expected Outcomes / Deliverables"
                value={
                  <p className="text-sm text-[#2F3437] leading-relaxed whitespace-pre-wrap">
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
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
                  4. Budget Estimate
                </h2>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#111111]">
                  Total: Rs. {budgetTotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="divide-y divide-[#EAEAEA]">
                {p.budgetItems
                  .filter((b) => b.budgetHead || b.estimatedAmount)
                  .map((b, idx) => (
                    <div
                      key={idx}
                      className="py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <div className="font-medium text-[#111111]">
                          {b.budgetHead || '—'}
                        </div>
                        <div className="text-xs text-[#787774]">
                          {b.sourceOfFunding || '—'}
                          {b.remarks ? ` • ${b.remarks}` : ''}
                        </div>
                      </div>
                      <div className="font-mono tabular-nums font-medium text-[#111111] shrink-0">
                        Rs. {b.estimatedAmount || '0'}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Section 5 & 6: Speakers & Collaboration */}
            <div className="py-6 space-y-6">
              <div className="space-y-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
                  5. Resource Persons / Speakers / Judges
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {p.resourcePersons.map((rp, idx) => (
                    <div key={idx}>
                      <div className="text-sm font-medium text-[#111111]">
                        {rp.name || '—'}{' '}
                        {rp.role && (
                          <span className="text-xs font-normal text-[#787774]">
                            ({rp.role})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#787774]">
                        {rp.designationOrganisation || '—'}
                      </div>
                      <div className="text-xs text-[#787774] font-mono">
                        {rp.contactEmail || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#EAEAEA]">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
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
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
                7. Documentation Checklist
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {p.documentationChecklist.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 text-xs py-1"
                  >
                    <div>
                      <div className="font-medium text-[#2F3437]">
                        {doc.document}
                      </div>
                      {doc.remarks && (
                        <div className="text-[#787774]">{doc.remarks}</div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-semibold ${
                        doc.attached === 'Yes'
                          ? 'text-[#346538]'
                          : 'text-[#787774]'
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
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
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

              <div className="pt-4 border-t border-[#EAEAEA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#787774]">
                <div>
                  <span className="font-medium text-[#111111]">Declaration:</span>{' '}
                  {p.organizerName || event.convenerName} (Signed:{' '}
                  <span className="italic">
                    {p.organizerSignature || event.convenerName}
                  </span>
                  )
                </div>
                <div className="font-mono">Date: {p.organizerDate || '—'}</div>
              </div>
            </div>
          </div>

          {/* Right Sticky Rail */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-8 print:hidden">
            {event.status === 'REJECTED' && (
              <div className="bg-[#FDEBEC] border border-[#F6D2D4] rounded-[8px] p-5 space-y-2">
                <div className="text-xs font-semibold text-[#9F2F2D]">
                  Rejected by{' '}
                  {event.rejectedByRole
                    ? ROLE_META[event.rejectedByRole].shortLabel
                    : 'Reviewer'}
                </div>
                <p className="text-xs text-[#9F2F2D]/90">{event.rejectedRemark}</p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(event)}
                    className="mt-2 w-full inline-flex items-center justify-center gap-1.5 bg-[#9F2F2D] hover:bg-[#842523] text-[#FFFFFF] text-xs font-medium py-2 rounded-[6px] cursor-pointer transition-colors"
                  >
                    <IconPencil className="w-3.5 h-3.5" />
                    Edit &amp; Reapply to HOS
                  </button>
                )}
              </div>
            )}

            {canReview && (
              <div className="bg-[#FFFFFF] border border-[#111111] rounded-[8px] p-6 space-y-4">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#787774]">
                    Pending Decision
                  </div>
                  <h3 className="text-base font-semibold text-[#111111] mt-0.5">
                    {ROLE_META[currentUser.role].label}
                  </h3>
                </div>

                {error && (
                  <div className="bg-[#FDEBEC] border border-[#F6D2D4] text-[#9F2F2D] text-xs rounded-[6px] px-3 py-2">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    Official remark *
                  </label>
                  <textarea
                    rows={3}
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="Add remark for approval or rejection..."
                    className="w-full rounded-[6px] bg-[#FBFBFA] border border-[#EAEAEA] px-3 py-2 text-xs text-[#111111] placeholder:text-[#A3A29E] focus:outline-none focus:border-[#111111] transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('REJECT')}
                    className="inline-flex items-center justify-center gap-1.5 bg-[#FDEBEC] hover:bg-[#FADADB] text-[#9F2F2D] border border-[#F6D2D4] disabled:opacity-50 text-xs font-medium py-2.5 rounded-[6px] cursor-pointer transition-colors"
                  >
                    <IconXCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('APPROVE')}
                    className="inline-flex items-center justify-center gap-1.5 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-50 text-[#FFFFFF] text-xs font-medium py-2.5 rounded-[6px] cursor-pointer transition"
                  >
                    <IconCheckCircle className="w-3.5 h-3.5" />
                    {currentUser.role === 'VC' ? 'Final Approve' : 'Approve'}
                  </button>
                </div>
              </div>
            )}

            {/* Approval Stages */}
            <div className="bg-[#FFFFFF] rounded-[8px] border border-[#EAEAEA] p-6 space-y-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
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
                          <IconCheckCircle className="w-4 h-4 text-[#346538]" />
                        ) : st.status === 'REJECTED' ? (
                          <IconXCircle className="w-4 h-4 text-[#9F2F2D]" />
                        ) : (
                          <IconClock
                            className={`w-4 h-4 ${
                              isCurrent ? 'text-[#956400]' : 'text-[#C4C3BF]'
                            }`}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111111]">
                            {meta.shortLabel}
                          </span>
                          <span className="font-mono text-[11px] text-[#787774]">
                            {formatDate(st.actionAt)}
                          </span>
                        </div>
                        <div className="text-xs text-[#787774]">
                          {st.reviewerName || meta.defaultTitle}
                        </div>
                        {st.remark && (
                          <p className="text-xs text-[#2F3437] bg-[#F7F6F3] border border-[#EAEAEA] rounded-[6px] px-2.5 py-1.5 mt-1.5">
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
            <div className="bg-[#FFFFFF] rounded-[8px] border border-[#EAEAEA] p-6 space-y-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#787774]">
                Activity Log
              </h3>
              <div className="space-y-3">
                {event.history.map((h) => (
                  <div
                    key={h.id}
                    className="border-l border-[#EAEAEA] pl-3 py-0.5 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#111111]">
                        {ROLE_META[h.actorRole as Role]?.shortLabel || h.actorRole}
                      </span>
                      <span className="font-mono text-[10px] text-[#787774]">
                        {formatDateTime(h.createdAt)}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-[#787774]">
                      {h.action} • Cycle {h.cycle}
                    </div>
                    <p className="text-xs text-[#2F3437]">{h.remark}</p>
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
