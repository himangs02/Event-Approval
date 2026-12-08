'use client';

import React, { useMemo, useState } from 'react';
import {
  Plus,
  LogOut,
  Search,
  Calendar,
  MapPin,
  Pencil,
  Lock,
  ArrowUpRight,
  FileText,
} from 'lucide-react';
import type { EventRecord, User } from '@/lib/types';
import {
  APPROVAL_ROLES,
  ROLE_META,
  STATUS_META,
  canConvenerEditEvent,
  canRoleReviewEvent,
} from '@/lib/workflow';

interface PortalDashboardProps {
  user: User;
  events: EventRecord[];
  onLogout: () => void;
  onCreateNew: () => void;
  onViewEvent: (event: EventRecord) => void;
  onEditEvent: (event: EventRecord) => void;
}

type FilterTab = 'ACTION' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'ALL';

export default function PortalDashboard({
  user,
  events,
  onLogout,
  onCreateNew,
  onViewEvent,
  onEditEvent,
}: PortalDashboardProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    const action = events.filter((e) =>
      user.role === 'CONVENER'
        ? e.status === 'REJECTED'
        : canRoleReviewEvent(e, user.role)
    ).length;
    const inProgress = events.filter(
      (e) => e.status !== 'APPROVED' && e.status !== 'REJECTED'
    ).length;
    const approved = events.filter((e) => e.status === 'APPROVED').length;
    const rejected = events.filter((e) => e.status === 'REJECTED').length;
    return { action, inProgress, approved, rejected, all: events.length };
  }, [events, user.role]);

  const filteredEvents = useMemo(() => {
    const base = (() => {
      switch (activeTab) {
        case 'ACTION':
          return events.filter((e) =>
            user.role === 'CONVENER'
              ? e.status === 'REJECTED'
              : canRoleReviewEvent(e, user.role)
          );
        case 'IN_PROGRESS':
          return events.filter(
            (e) => e.status !== 'APPROVED' && e.status !== 'REJECTED'
          );
        case 'APPROVED':
          return events.filter((e) => e.status === 'APPROVED');
        case 'REJECTED':
          return events.filter((e) => e.status === 'REJECTED');
        default:
          return events;
      }
    })();

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (e) =>
        e.proforma.eventTitle.toLowerCase().includes(q) ||
        e.proforma.schoolDepartment.toLowerCase().includes(q) ||
        e.referenceCode.toLowerCase().includes(q) ||
        e.convenerName.toLowerCase().includes(q)
    );
  }, [activeTab, events, searchQuery, user.role]);

  return (
    <div className="min-h-screen bg-[#f6f7f9]">
      {/* Minimal Sticky Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/80 border-b border-black/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gray-900 text-amber-300 flex items-center justify-center font-bold text-xs">
              GU
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-gray-900">
                Geeta University
              </span>
              <span className="hidden sm:inline text-xs text-gray-400">
                / Event Approval
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-right">
              <div>
                <div className="text-xs font-medium text-gray-900">
                  {user.name}
                </div>
                <div className="text-[11px] text-gray-400">
                  {ROLE_META[user.role].shortLabel}
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold flex items-center justify-center ring-1 ring-black/[0.06]">
                {user.name.charAt(0)}
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 bg-white hover:bg-gray-50 ring-1 ring-black/[0.08] px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Role
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-10 space-y-8">
        {/* Clean Editorial Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-indigo-600 mb-1">
              {ROLE_META[user.role].label}
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 tracking-tight">
              Event Proposals
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {user.role === 'CONVENER'
                ? 'Submit new event proformas, revise rejected proposals, and view approved events.'
                : 'Review proposals at your stage, leave remarks, and view all approved events.'}
            </p>
          </div>

          {user.role === 'CONVENER' && (
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Event Proforma
            </button>
          )}
        </div>

        {/* Unified Metric Strip */}
        <div className="bg-white rounded-2xl ring-1 ring-black/[0.05] shadow-[0_2px_12px_rgba(0,0,0,0.03)] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-gray-100">
          {[
            {
              tab: 'ACTION' as FilterTab,
              label:
                user.role === 'CONVENER'
                  ? 'Needs Revision'
                  : 'Pending My Approval',
              value: counts.action,
              accent: 'text-amber-600',
            },
            {
              tab: 'IN_PROGRESS' as FilterTab,
              label: 'In Pipeline',
              value: counts.inProgress,
              accent: 'text-indigo-600',
            },
            {
              tab: 'APPROVED' as FilterTab,
              label: 'Approved',
              value: counts.approved,
              accent: 'text-emerald-600',
            },
            {
              tab: 'ALL' as FilterTab,
              label: 'Total Proformas',
              value: counts.all,
              accent: 'text-gray-900',
            },
          ].map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className={`p-5 text-left transition cursor-pointer first:rounded-tl-2xl lg:first:rounded-l-2xl last:rounded-br-2xl lg:last:rounded-r-2xl ${
                activeTab === item.tab ? 'bg-gray-50/90' : 'hover:bg-gray-50/50'
              }`}
            >
              <div className="text-xs font-medium text-gray-500">{item.label}</div>
              <div className={`text-2xl font-semibold mt-1 ${item.accent}`}>
                {item.value}
              </div>
            </button>
          ))}
        </div>

        {/* Filter Pills + Search */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${counts.all})` },
                {
                  id: 'ACTION',
                  label:
                    user.role === 'CONVENER'
                      ? `Needs Revision (${counts.action})`
                      : `Pending Me (${counts.action})`,
                },
                { id: 'IN_PROGRESS', label: `In Pipeline (${counts.inProgress})` },
                { id: 'APPROVED', label: `Approved (${counts.approved})` },
                { id: 'REJECTED', label: `Rejected (${counts.rejected})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                  activeTab === tab.id
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:text-gray-900 bg-white ring-1 ring-black/[0.06]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="w-full rounded-full bg-white ring-1 ring-black/[0.07] pl-9 pr-4 py-1.5 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
        </div>

        {/* Clean Event List */}
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl ring-1 ring-black/[0.05] p-14 text-center">
            <FileText className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <div className="text-sm font-medium text-gray-900">
              No events in this view
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Switch filters or create a new event proforma.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((ev) => {
              const statusMeta = STATUS_META[ev.status];
              const canReview = canRoleReviewEvent(ev, user.role);
              const canEdit = canConvenerEditEvent(ev, user.role);
              const approvedCount = APPROVAL_ROLES.filter(
                (r) => ev.stages[r].status === 'APPROVED'
              ).length;

              return (
                <div
                  key={ev.id}
                  onClick={() => onViewEvent(ev)}
                  className="bg-white rounded-2xl ring-1 ring-black/[0.05] hover:ring-black/[0.14] shadow-[0_1px_3px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05)] p-5 sm:p-6 transition-all duration-200 cursor-pointer group"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[11px] font-medium text-gray-400">
                          {ev.referenceCode}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        {ev.cycle > 1 && (
                          <span className="text-[11px] text-gray-400">
                            Cycle #{ev.cycle}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition truncate">
                        {ev.proforma.eventTitle}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span>{ev.proforma.schoolDepartment}</span>
                        {ev.proforma.proposedDates && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            {ev.proforma.proposedDates}
                          </span>
                        )}
                        {ev.proforma.venue && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            {ev.proforma.venue}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right Side: Mini Progress Bar & Action */}
                    <div
                      className="flex items-center gap-5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="hidden md:block w-36">
                        <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1.5">
                          <span>Approvals</span>
                          <span className="font-medium text-gray-700">
                            {approvedCount}/5
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {APPROVAL_ROLES.map((r) => {
                            const st = ev.stages[r].status;
                            const isCur = statusMeta.pendingRole === r;
                            return (
                              <div
                                key={r}
                                title={`${r}: ${st}`}
                                className={`h-1.5 rounded-full ${
                                  st === 'APPROVED'
                                    ? 'bg-emerald-500'
                                    : st === 'REJECTED'
                                    ? 'bg-rose-500'
                                    : isCur
                                    ? 'bg-amber-400'
                                    : 'bg-gray-200'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>

                      {canReview && (
                        <button
                          type="button"
                          onClick={() => onViewEvent(ev)}
                          className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-medium px-3.5 py-2 rounded-xl transition cursor-pointer"
                        >
                          Review
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {user.role === 'CONVENER' && canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditEvent(ev)}
                          className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 ring-1 ring-amber-200 text-xs font-medium px-3.5 py-2 rounded-xl transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {ev.status === 'REJECTED' ? 'Edit & Reapply' : 'Edit'}
                        </button>
                      )}

                      {user.role === 'CONVENER' && !canEdit && (
                        <span
                          title="Edit blocked after HOS approval"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 bg-gray-50 px-2.5 py-1.5 rounded-lg"
                        >
                          <Lock className="w-3 h-3" />
                          Locked
                        </span>
                      )}

                      {!canReview && user.role !== 'CONVENER' && (
                        <button
                          type="button"
                          onClick={() => onViewEvent(ev)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          Open
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
