'use client';

import React, { useMemo, useState } from 'react';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconPlus,
  IconRotateCcw,
  IconTrash,
} from './Icons';
import type { EventRecord, ProformaData } from '@/lib/types';
import { createEmptyProforma } from '@/lib/workflow';
import DateRangePicker from './DateRangePicker';

interface ProformaFormProps {
  convenerName: string;
  initialEvent?: EventRecord | null;
  onCancel: () => void;
  onSaved: (event: EventRecord) => void;
}

const TARGET_AUDIENCE_OPTIONS = [
  'Students',
  'Faculty',
  'Industry',
  'External Participants',
  'All',
];

const COLLABORATION_OPTIONS = [
  'MoU Partner',
  'Sponsor',
  'Knowledge Partner',
  'Technical Support',
  'NA',
];

const CATEGORY_SUGGESTIONS = [
  'Workshop / Seminar / Webinar',
  'Conference / Symposium',
  'Hackathon / Innovation & Entrepreneurship',
  'FDP / STTP / Training Program',
  'Guest Lecture / Expert Talk',
  'Cultural / Sports / Social Outreach',
  'Research / IPR / SDG Activity',
];

const STEPS = [
  { id: 1, title: 'Event Details', subtitle: 'Schedule, mode & audience' },
  { id: 2, title: 'Team & Speakers', subtitle: 'Organizers & resource persons' },
  { id: 3, title: 'Outcomes & SDG', subtitle: 'Objectives & SDG mapping' },
  { id: 4, title: 'Budget & Partners', subtitle: 'Estimates & collaborations' },
  { id: 5, title: 'Venue & Submit', subtitle: 'Checklist & declaration' },
];

const inputClass =
  'w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#111111] transition';

const labelClass = 'block text-xs font-medium text-gray-700 mb-1.5';

export default function ProformaForm({
  convenerName,
  initialEvent,
  onCancel,
  onSaved,
}: ProformaFormProps) {
  const isEdit = Boolean(initialEvent);
  const isRejected = initialEvent?.status === 'REJECTED';

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ProformaData>(() =>
    initialEvent ? initialEvent.proforma : createEmptyProforma(convenerName)
  );
  const [resubmitRemark, setResubmitRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const filteredCategories = useMemo(() => {
    const q = form.eventCategory.trim().toLowerCase();
    if (!q) return CATEGORY_SUGGESTIONS;
    return CATEGORY_SUGGESTIONS.filter((c) => c.toLowerCase().includes(q));
  }, [form.eventCategory]);

  const budgetTotal = useMemo(() => {
    return form.budgetItems.reduce((sum, item) => {
      const val = parseFloat(item.estimatedAmount.replace(/,/g, ''));
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [form.budgetItems]);

  const toggleAudience = (option: string) => {
    setForm((prev) => {
      const exists = prev.targetAudience.includes(option);
      return {
        ...prev,
        targetAudience: exists
          ? prev.targetAudience.filter((a) => a !== option)
          : [...prev.targetAudience, option],
      };
    });
  };

  const toggleCollaboration = (option: string) => {
    setForm((prev) => {
      const exists = prev.collaborationNature.includes(option);
      let next: string[];
      if (option === 'NA') {
        next = exists ? [] : ['NA'];
      } else {
        const withoutNA = prev.collaborationNature.filter((c) => c !== 'NA');
        next = exists
          ? withoutNA.filter((c) => c !== option)
          : [...withoutNA, option];
      }
      return { ...prev, collaborationNature: next };
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    if (!form.schoolDepartment.trim() || !form.eventTitle.trim()) {
      setStep(1);
      setError('Please enter both School/Department and Event Title in Step 1.');
      return;
    }

    setSubmitting(true);
    try {
      const url = isEdit ? `/api/events/${initialEvent!.id}` : '/api/events';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proforma: form,
          resubmitRemark: isRejected ? resubmitRemark : undefined,
        }),
      });

      const data = (await res.json()) as { event?: EventRecord; error?: string };
      if (!res.ok || !data.event) {
        setError(data.error || 'Failed to save proforma.');
        return;
      }

      onSaved(data.event);
    } catch {
      setError('Network error while saving proforma.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] py-8 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Clean Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 bg-white border border-[#EAEAEA] px-3 py-2 rounded-[6px] cursor-pointer transition"
            >
              <IconArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div>
              <div className="text-[11px] font-medium text-amber-700">
                Geeta University • Event Approval Proforma
              </div>
              <h1 className="text-lg sm:text-xl font-semibold text-gray-900 tracking-tight">
                {isRejected
                  ? `Edit & Reapply (${initialEvent?.referenceCode})`
                  : isEdit
                  ? `Edit Proforma (${initialEvent?.referenceCode})`
                  : 'New Event Proposal'}
              </h1>
            </div>
          </div>

          {isEdit && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-2 bg-[#111111] hover:bg-[#2F3437] disabled:opacity-50 text-white text-xs font-medium px-4 py-2.5 rounded-[6px] cursor-pointer transition"
            >
              {isRejected ? (
                <>
                  <IconRotateCcw className="w-3.5 h-3.5" />
                  {submitting ? 'Reapplying...' : 'Save & Reapply to HOS'}
                </>
              ) : (
                <>
                  <IconArrowRight className="w-3.5 h-3.5" />
                  {submitting ? 'Saving...' : 'Save Changes'}
                </>
              )}
            </button>
          )}
        </div>

        {isRejected && initialEvent?.rejectedRemark && (
          <div className="bg-[#FDEBEC] border border-[#F6D2D4] rounded-[8px] p-5">
            <div className="text-xs font-semibold text-rose-900">
              Rejected by {initialEvent.rejectedByRole}: {initialEvent.rejectedRemark}
            </div>
            <input
              type="text"
              value={resubmitRemark}
              onChange={(e) => setResubmitRemark(e.target.value)}
              placeholder="Optional resubmission note for HOS & reviewers..."
              className="mt-3 w-full rounded-[6px] bg-white ring-1 ring-rose-200 px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
          </div>
        )}

        {error && (
          <div className="bg-[#FDEBEC] border border-[#F6D2D4] text-[#9F2F2D] text-sm rounded-[8px] px-4 py-3">
            {error}
          </div>
        )}

        {/* Two-Column Wizard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Stepper */}
          <aside className="lg:col-span-4 bg-white rounded-[8px] border border-[#EAEAEA] p-3 space-y-1 lg:sticky lg:top-8">
            {STEPS.map((s) => {
              const isActive = step === s.id;
              const isDone = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`w-full text-left flex items-center gap-3 px-3.5 py-3 rounded-[6px] transition cursor-pointer ${
                    isActive
                      ? 'bg-[#111111] text-white'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-white text-gray-900'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {isDone ? <IconCheck className="w-3.5 h-3.5" /> : s.id}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{s.title}</div>
                    <div
                      className={`text-[11px] truncate ${
                        isActive ? 'text-gray-300' : 'text-gray-400'
                      }`}
                    >
                      {s.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Form Canvas */}
          <div className="lg:col-span-8 bg-white rounded-[8px] border border-[#EAEAEA] p-6 sm:p-10">
            {/* STEP 1: EVENT DETAILS */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <div className="text-xs font-medium text-[#787774]">
                    Step 1 of 5 • Section 1
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900 mt-0.5">
                    Event Details
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>School / Department *</label>
                    <input
                      type="text"
                      value={form.schoolDepartment}
                      onChange={(e) =>
                        setForm({ ...form, schoolDepartment: e.target.value })
                      }
                      placeholder="e.g., School of Computer Science & Engineering"
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Event Title *</label>
                    <input
                      type="text"
                      value={form.eventTitle}
                      onChange={(e) =>
                        setForm({ ...form, eventTitle: e.target.value })
                      }
                      placeholder="e.g., NexHack 2.0 — National Level Hackathon"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Event Category (Annexure 1)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.eventCategory}
                        onFocus={() => setCategoryOpen(true)}
                        onBlur={() => setTimeout(() => setCategoryOpen(false), 120)}
                        onChange={(e) => {
                          setForm({ ...form, eventCategory: e.target.value });
                          setCategoryOpen(true);
                        }}
                        placeholder="Select or type category"
                        className={`${inputClass} pr-9`}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label="Toggle category suggestions"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setCategoryOpen((prev) => !prev);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787774] hover:text-[#111111] p-1 cursor-pointer"
                      >
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-3.5 h-3.5">
                          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>

                      {categoryOpen && filteredCategories.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-[8px] bg-[#FFFFFF] border border-[#EAEAEA] shadow-[0_6px_20px_rgba(17,17,17,0.06)] py-1 max-h-60 overflow-y-auto">
                          {filteredCategories.map((c) => {
                            const isSelected = form.eventCategory === c;
                            return (
                              <button
                                key={c}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setForm({ ...form, eventCategory: c });
                                  setCategoryOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2 text-sm transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-[#F7F6F3] text-[#111111] font-medium"
                                    : "text-[#2F3437] hover:bg-[#F7F6F3] hover:text-[#111111]"
                                }`} >
                                {c}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Event Sub Category (Annexure 1)
                    </label>
                    <input
                      type="text"
                      value={form.eventSubCategory}
                      onChange={(e) =>
                        setForm({ ...form, eventSubCategory: e.target.value })
                      }
                      placeholder="e.g., MIC / IIC Innovation"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Proposed Date(s)</label>
                    <DateRangePicker
                      value={form.proposedDates}
                      onChange={(val) => setForm({ ...form, proposedDates: val })}
                      placeholder="e.g., 22-12-2026 to 23-12-2026"
                      inputClassName={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Venue</label>
                    <input
                      type="text"
                      value={form.venue}
                      onChange={(e) => setForm({ ...form, venue: e.target.value })}
                      placeholder="e.g., Main Auditorium"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Start Time</label>
                    <input
                      type="text"
                      value={form.startTime}
                      onChange={(e) =>
                        setForm({ ...form, startTime: e.target.value })
                      }
                      placeholder="09:30 AM"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>End Time</label>
                    <input
                      type="text"
                      value={form.endTime}
                      onChange={(e) =>
                        setForm({ ...form, endTime: e.target.value })
                      }
                      placeholder="04:30 PM"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Total Hours / Days</label>
                    <input
                      type="text"
                      value={form.totalHoursDays}
                      onChange={(e) =>
                        setForm({ ...form, totalHoursDays: e.target.value })
                      }
                      placeholder="e.g., 7 Hours / 1 Day"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Expected Participants</label>
                    <input
                      type="text"
                      value={form.expectedParticipants}
                      onChange={(e) =>
                        setForm({ ...form, expectedParticipants: e.target.value })
                      }
                      placeholder="e.g., 150"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Mode</label>
                    <div className="inline-flex p-1 bg-gray-100 rounded-[6px] gap-1">
                      {(['Online', 'Offline', 'Hybrid'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setForm({ ...form, mode: m })}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                            form.mode === m
                              ? 'bg-white text-gray-900 shadow-2xs'
                              : 'text-gray-500 hover:text-gray-900'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Registration Fee</label>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex p-1 bg-gray-100 rounded-[6px] gap-1">
                        {(['Free', 'Paid'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                registrationFeeType: t,
                                registrationFeeAmount:
                                  t === 'Free' ? '' : form.registrationFeeAmount,
                              })
                            }
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                              form.registrationFeeType === t
                                ? 'bg-white text-gray-900 shadow-2xs'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      {form.registrationFeeType === 'Paid' && (
                        <input
                          type="text"
                          value={form.registrationFeeAmount}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              registrationFeeAmount: e.target.value,
                            })
                          }
                          placeholder="Rs."
                          className="w-24 rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] px-3 py-1.5 text-sm"
                        />
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Target Audience</label>
                    <div className="flex flex-wrap gap-2">
                      {TARGET_AUDIENCE_OPTIONS.map((opt) => {
                        const selected = form.targetAudience.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => toggleAudience(opt)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                              selected
                                ? 'bg-[#111111] text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: TEAM & SPEAKERS */}
            {step === 2 && (
              <div className="space-y-8">
                <div>
                  <div className="text-xs font-medium text-[#787774]">
                    Step 2 of 5 • Sections 2 &amp; 5
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900 mt-0.5">
                    Organizing Team &amp; Resource Persons
                  </h2>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-gray-700">
                    Organizing Team
                  </div>
                  {form.organizingTeam.map((member, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-[#F7F6F3] rounded-[8px] p-3.5"
                    >
                      <div className="sm:col-span-4 text-xs font-medium text-gray-700">
                        {member.role}
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={member.name}
                          onChange={(e) => {
                            const next = [...form.organizingTeam];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setForm({ ...form, organizingTeam: next });
                          }}
                          placeholder="Full Name"
                          className="w-full rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={member.departmentDesignation}
                          onChange={(e) => {
                            const next = [...form.organizingTeam];
                            next[idx] = {
                              ...next[idx],
                              departmentDesignation: e.target.value,
                            };
                            setForm({ ...form, organizingTeam: next });
                          }}
                          placeholder="Dept / Designation"
                          className="w-full rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-gray-700">
                      Resource Persons / Speakers / Judges
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          resourcePersons: [
                            ...prev.resourcePersons,
                            {
                              name: '',
                              designationOrganisation: '',
                              role: '',
                              contactEmail: '',
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#787774] hover:text-[#111111] cursor-pointer"
                    >
                      <IconPlus className="w-3.5 h-3.5" /> Add Speaker
                    </button>
                  </div>

                  {form.resourcePersons.map((rp, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#F7F6F3] rounded-[8px] p-3.5"
                    >
                      <input
                        type="text"
                        value={rp.name}
                        onChange={(e) => {
                          const next = [...form.resourcePersons];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setForm({ ...form, resourcePersons: next });
                        }}
                        placeholder="Name"
                        className="sm:col-span-3 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={rp.designationOrganisation}
                        onChange={(e) => {
                          const next = [...form.resourcePersons];
                          next[idx] = {
                            ...next[idx],
                            designationOrganisation: e.target.value,
                          };
                          setForm({ ...form, resourcePersons: next });
                        }}
                        placeholder="Designation & Org"
                        className="sm:col-span-4 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={rp.role}
                        onChange={(e) => {
                          const next = [...form.resourcePersons];
                          next[idx] = { ...next[idx], role: e.target.value };
                          setForm({ ...form, resourcePersons: next });
                        }}
                        placeholder="Role"
                        className="sm:col-span-2 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={rp.contactEmail}
                        onChange={(e) => {
                          const next = [...form.resourcePersons];
                          next[idx] = {
                            ...next[idx],
                            contactEmail: e.target.value,
                          };
                          setForm({ ...form, resourcePersons: next });
                        }}
                        placeholder="Contact / Email"
                        className="sm:col-span-2 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <div className="sm:col-span-1 flex justify-end">
                        {form.resourcePersons.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                resourcePersons: prev.resourcePersons.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 3: OUTCOMES & SDG */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <div className="text-xs font-medium text-[#787774]">
                    Step 3 of 5 • Section 3
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900 mt-0.5">
                    Objectives, Outcomes &amp; SDG Alignment
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Objectives of the Event</label>
                    <textarea
                      rows={4}
                      value={form.objectives}
                      onChange={(e) =>
                        setForm({ ...form, objectives: e.target.value })
                      }
                      placeholder="Describe the key objectives of this event..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Expected Learning Outcomes / Deliverables
                    </label>
                    <textarea
                      rows={4}
                      value={form.expectedOutcomes}
                      onChange={(e) =>
                        setForm({ ...form, expectedOutcomes: e.target.value })
                      }
                      placeholder="List expected learning outcomes or deliverables..."
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className={labelClass}>Link to SDG Goal(s)</label>
                      <input
                        type="text"
                        value={form.sdgLink}
                        onChange={(e) =>
                          setForm({ ...form, sdgLink: e.target.value })
                        }
                        placeholder="e.g., Quality Education"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>SDG No.(s)</label>
                      <input
                        type="text"
                        value={form.sdgNumbers}
                        onChange={(e) =>
                          setForm({ ...form, sdgNumbers: e.target.value })
                        }
                        placeholder="e.g., SDG 4, SDG 9"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>SDG Title</label>
                      <input
                        type="text"
                        value={form.sdgTitle}
                        onChange={(e) =>
                          setForm({ ...form, sdgTitle: e.target.value })
                        }
                        placeholder="e.g., Industry & Innovation"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: BUDGET & COLLABORATION */}
            {step === 4 && (
              <div className="space-y-8">
                <div>
                  <div className="text-xs font-medium text-[#787774]">
                    Step 4 of 5 • Sections 4 &amp; 6
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900 mt-0.5">
                    Budget Estimate &amp; External Collaboration
                  </h2>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-gray-700">
                      Budget Estimate (Total: Rs.{' '}
                      {budgetTotal.toLocaleString('en-IN')})
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          budgetItems: [
                            ...prev.budgetItems,
                            {
                              sNo: prev.budgetItems.length + 1,
                              budgetHead: '',
                              estimatedAmount: '',
                              sourceOfFunding: '',
                              remarks: '',
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#787774] hover:text-[#111111] cursor-pointer"
                    >
                      <IconPlus className="w-3.5 h-3.5" /> Add Row
                    </button>
                  </div>

                  {form.budgetItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#F7F6F3] rounded-[8px] p-3.5"
                    >
                      <input
                        type="text"
                        value={item.budgetHead}
                        onChange={(e) => {
                          const next = [...form.budgetItems];
                          next[idx] = { ...next[idx], budgetHead: e.target.value };
                          setForm({ ...form, budgetItems: next });
                        }}
                        placeholder="Budget Head"
                        className="sm:col-span-4 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={item.estimatedAmount}
                        onChange={(e) => {
                          const next = [...form.budgetItems];
                          next[idx] = {
                            ...next[idx],
                            estimatedAmount: e.target.value,
                          };
                          setForm({ ...form, budgetItems: next });
                        }}
                        placeholder="Amount (Rs.)"
                        className="sm:col-span-2 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={item.sourceOfFunding}
                        onChange={(e) => {
                          const next = [...form.budgetItems];
                          next[idx] = {
                            ...next[idx],
                            sourceOfFunding: e.target.value,
                          };
                          setForm({ ...form, budgetItems: next });
                        }}
                        placeholder="Source of Funding"
                        className="sm:col-span-3 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={item.remarks}
                        onChange={(e) => {
                          const next = [...form.budgetItems];
                          next[idx] = { ...next[idx], remarks: e.target.value };
                          setForm({ ...form, budgetItems: next });
                        }}
                        placeholder="Remarks"
                        className="sm:col-span-2 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-2 text-sm"
                      />
                      <div className="sm:col-span-1 flex justify-end">
                        {form.budgetItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                budgetItems: prev.budgetItems
                                  .filter((_, i) => i !== idx)
                                  .map((b, i) => ({ ...b, sNo: i + 1 })),
                              }))
                            }
                            className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <div className="text-xs font-semibold text-gray-700">
                    Industry / External Collaboration
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>
                        Industry / Organisation Involved
                      </label>
                      <input
                        type="text"
                        value={form.industryOrganisation}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            industryOrganisation: e.target.value,
                          })
                        }
                        placeholder="Name of partnering industry / external organisation (or NA)"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Nature of Collaboration</label>
                      <div className="flex flex-wrap gap-1.5">
                        {COLLABORATION_OPTIONS.map((opt) => {
                          const selected =
                            form.collaborationNature.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleCollaboration(opt)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                                selected
                                  ? 'bg-[#111111] text-white'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>
                        MoU Reference No. (if any)
                      </label>
                      <input
                        type="text"
                        value={form.mouReferenceNo}
                        onChange={(e) =>
                          setForm({ ...form, mouReferenceNo: e.target.value })
                        }
                        placeholder="e.g., GU/MOU/2025/..."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: VENUE, CHECKLIST & DECLARATION */}
            {step === 5 && (
              <div className="space-y-8">
                <div>
                  <div className="text-xs font-medium text-[#787774]">
                    Step 5 of 5 • Sections 7, 8 &amp; Declaration
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900 mt-0.5">
                    Checklist, Venue &amp; Final Submission
                  </h2>
                </div>

                {/* Documentation Checklist */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-gray-700">
                    Documentation Checklist
                  </div>
                  {form.documentationChecklist.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 bg-[#F7F6F3] rounded-[8px] p-3.5"
                    >
                      <div className="text-xs font-medium text-gray-800 sm:w-5/12">
                        {doc.document}
                      </div>
                      <div className="inline-flex p-0.5 bg-gray-200/70 rounded-lg gap-0.5 shrink-0">
                        {(['Yes', 'No'] as const).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              const next = [...form.documentationChecklist];
                              next[idx] = { ...next[idx], attached: val };
                              setForm({ ...form, documentationChecklist: next });
                            }}
                            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
                              doc.attached === val
                                ? val === 'Yes'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-gray-900 shadow-2xs'
                                : 'text-gray-600'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={doc.remarks}
                        onChange={(e) => {
                          const next = [...form.documentationChecklist];
                          next[idx] = { ...next[idx], remarks: e.target.value };
                          setForm({ ...form, documentationChecklist: next });
                        }}
                        placeholder="Remarks"
                        className="w-full sm:w-5/12 rounded-[6px] bg-white border border-[#EAEAEA] px-3 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                {/* Venue Booking */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <div className="text-xs font-semibold text-gray-700">
                    Venue Booking Requirement
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Venue Required</label>
                      <div className="inline-flex p-1 bg-gray-100 rounded-[6px] gap-1">
                        {(['Yes', 'No'] as const).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setForm({ ...form, venueRequired: v })}
                            className={`px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                              form.venueRequired === v
                                ? 'bg-white text-gray-900 shadow-2xs'
                                : 'text-gray-500'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>
                        Expected Participants (Venue)
                      </label>
                      <input
                        type="text"
                        value={form.venueExpectedParticipants}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            venueExpectedParticipants: e.target.value,
                          })
                        }
                        placeholder="Number"
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Preferred Venue</label>
                      <input
                        type="text"
                        value={form.preferredVenue}
                        onChange={(e) =>
                          setForm({ ...form, preferredVenue: e.target.value })
                        }
                        placeholder="Name of venue / hall / auditorium"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Booking From</label>
                      <DateRangePicker
                        mode="datetime"
                        value={form.venueBookingFrom}
                        onChange={(val) =>
                          setForm({ ...form, venueBookingFrom: val })
                        }
                        placeholder="Date & Time"
                        inputClassName={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Booking To</label>
                      <DateRangePicker
                        mode="datetime"
                        value={form.venueBookingTo}
                        onChange={(val) =>
                          setForm({ ...form, venueBookingTo: val })
                        }
                        placeholder="Date & Time"
                        inputClassName={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>
                        Venue Setup Requirements
                      </label>
                      <input
                        type="text"
                        value={form.venueSetupRequirements}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            venueSetupRequirements: e.target.value,
                          })
                        }
                        placeholder="Seating, stage, projector, sound system, etc."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                {/* Declaration */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <p className="text-xs italic text-gray-500">
                    Declaration by Organizer: &ldquo;I hereby declare that the
                    above information is true and correct to the best of my
                    knowledge.&rdquo;
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Organizer Name</label>
                      <input
                        type="text"
                        value={form.organizerName}
                        onChange={(e) =>
                          setForm({ ...form, organizerName: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Signature</label>
                      <input
                        type="text"
                        value={form.organizerSignature}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            organizerSignature: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Date</label>
                      <input
                        type="date"
                        value={form.organizerDate}
                        onChange={(e) =>
                          setForm({ ...form, organizerDate: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step Footer Navigation */}
            <div className="mt-10 pt-6 border-t border-gray-100 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-30 px-4 py-2 rounded-[6px] border border-[#EAEAEA] cursor-pointer transition"
              >
                <IconArrowLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(5, s + 1))}
                  className="inline-flex items-center gap-1.5 bg-[#111111] hover:bg-[#2F3437] text-white text-xs font-medium px-5 py-2.5 rounded-[6px] cursor-pointer transition"
                >
                  Continue
                  <IconArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="inline-flex items-center gap-2 bg-[#111111] hover:bg-[#2F3437] disabled:opacity-50 text-white text-sm font-medium px-6 py-2.5 rounded-[6px] cursor-pointer transition"
                >
                  {isRejected ? (
                    <>
                      <IconRotateCcw className="w-4 h-4" />
                      {submitting ? 'Reapplying...' : 'Save & Reapply to HOS'}
                    </>
                  ) : (
                    <>
                      <IconArrowRight className="w-4 h-4" />
                      {submitting ? 'Submitting...' : 'Submit for Approval'}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
