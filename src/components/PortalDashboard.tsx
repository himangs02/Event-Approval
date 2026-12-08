'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { EventRecord, User } from '@/lib/types';
import {
  APPROVAL_ROLES,
  ROLE_META,
  STATUS_META,
  canConvenerEditEvent,
  canRoleReviewEvent,
} from '@/lib/workflow';
import {
  IconArrowUpRight,
  IconCalendar,
  IconFileText,
  IconLock,
  IconLogOut,
  IconMapPin,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSettings,
} from './Icons';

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
    <div className="min-h-dvh bg-[#FBFBFA]">
      <header className="sticky top-0 z-30 backdrop-blur-sm bg-[#FBFBFA]/90 border-b border-[#EAEAEA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[6px] bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-mono font-semibold text-xs">
              GU
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-[#111111]">
                Geeta University
              </span>
              <span className="hidden sm:inline text-xs text-[#787774]">
                / Event Approval
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#EAEAEA] px-3 py-1.5 rounded-[6px] transition-colors"
              >
                <IconSettings className="w-3.5 h-3.5" />
                Admin Portal
              </Link>
            )}

            <div className="hidden sm:flex items-center gap-2.5 text-right">
              <div>
                <div className="text-xs font-medium text-[#111111]">
                  {user.name}
                </div>
                <div className="text-[11px] text-[#787774]">
                  {ROLE_META[user.role].shortLabel}
                </div>
              </div>
              <div className="w-8 h-8 rounded-[6px] bg-[#F7F6F3] text-[#111111] text-xs font-semibold flex items-center justify-center border border-[#EAEAEA]">
                {user.name.charAt(0)}
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F3437] hover:text-[#111111] bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#EAEAEA] px-3 py-1.5 rounded-[6px] transition-colors cursor-pointer"
            >
              <IconLogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-12 space-y-10 animate-enter">
        {/* Editorial Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#787774] mb-1.5">
              {ROLE_META[user.role].label}
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#111111]">
              Event proposals
            </h1>
            <p className="text-sm text-[#787774] mt-1.5 max-w-xl">
              {user.role === 'CONVENER'
                ? 'Submit new event proformas, revise returned proposals, and track approvals.'
                : user.role === 'ADMIN'
                ? 'Overview of all event proformas across schools and approval stages.'
                : 'Review proposals awaiting your endorsement, record remarks, and track status.'}
            </p>
          </div>

          {user.role === 'CONVENER' && (
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] text-[#FFFFFF] text-sm font-medium px-4 py-2.5 rounded-[6px] transition cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              New event proforma
            </button>
          )}
        </div>

        {/* Unified Metric Strip */}
        <div className="bg-[#FFFFFF] rounded-[8px] border border-[#EAEAEA] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EAEAEA]">
          {[
            {
              tab: 'ACTION' as FilterTab,
              label:
                user.role === 'CONVENER'
                  ? 'Needs revision'
                  : 'Pending my review',
              value: counts.action,
            },
            {
              tab: 'IN_PROGRESS' as FilterTab,
              label: 'In pipeline',
              value: counts.inProgress,
            },
            {
              tab: 'APPROVED' as FilterTab,
              label: 'Approved',
              value: counts.approved,
            },
            {
              tab: 'ALL' as FilterTab,
              label: 'Total proformas',
              value: counts.all,
            },
          ].map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className={`p-5 sm:p-6 text-left transition-colors cursor-pointer ${
                activeTab === item.tab ? 'bg-[#F7F6F3]' : 'hover:bg-[#FBFBFA]'
              }`}
            >
              <div className="text-xs font-medium text-[#787774]">{item.label}</div>
              <div className="font-editorial tabular-nums text-3xl font-medium mt-1.5 text-[#111111]">
                {item.value}
              </div>
            </button>
          ))}
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${counts.all})` },
                {
                  id: 'ACTION',
                  label:
                    user.role === 'CONVENER'
                      ? `Needs revision (${counts.action})`
                      : `Pending me (${counts.action})`,
                },
                { id: 'IN_PROGRESS', label: `In pipeline (${counts.inProgress})` },
                { id: 'APPROVED', label: `Approved (${counts.approved})` },
                { id: 'REJECTED', label: `Rejected (${counts.rejected})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'text-[#2F3437] hover:text-[#111111] bg-[#FFFFFF] border border-[#EAEAEA] hover:bg-[#F7F6F3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <IconSearch className="w-3.5 h-3.5 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search proposals..."
              className="w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] pl-8 pr-3.5 py-1.5 text-xs text-[#111111] placeholder:text-[#A3A29E] focus:outline-none focus:border-[#111111] transition-colors"
            />
          </div>
        </div>

        {/* Event List */}
        {filteredEvents.length === 0 ? (
          <div className="bg-[#FFFFFF] rounded-[8px] border border-[#EAEAEA] p-16 text-center">
            <IconFileText className="w-7 h-7 text-[#C4C3BF] mx-auto mb-3" />
            <div className="text-sm font-medium text-[#111111]">
              No proposals in this view
            </div>
            <p className="text-xs text-[#787774] mt-1">
              Adjust your filter or create a new event proforma.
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
                  className="bg-[#FFFFFF] rounded-[8px] border border-[#EAEAEA] hover:border-[#CFCED0] hover:shadow-[0_2px_8px_rgba(0,0,0,0.03)] p-5 sm:p-6 transition-all duration-200 cursor-pointer group"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[11px] font-medium text-[#787774]">
                          {ev.referenceCode}
                        </span>
                        <span
                          className={`text-[10px] uppercase tracking-[0.06em] font-semibold px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        {ev.cycle > 1 && (
                          <span className="font-mono text-[11px] text-[#787774]">
                            Cycle {ev.cycle}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-semibold text-[#111111] group-hover:text-[#2F3437] transition-colors truncate">
                        {ev.proforma.eventTitle}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#787774]">
                        <span>{ev.proforma.schoolDepartment}</span>
                        {ev.proforma.proposedDates && (
                          <span className="inline-flex items-center gap-1.5">
                            <IconCalendar className="w-3.5 h-3.5 text-[#787774]" />
                            {ev.proforma.proposedDates}
                          </span>
                        )}
                        {ev.proforma.venue && (
                          <span className="inline-flex items-center gap-1.5">
                            <IconMapPin className="w-3.5 h-3.5 text-[#787774]" />
                            {ev.proforma.venue}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="hidden md:block w-36">
                        <div className="flex items-center justify-between text-[11px] text-[#787774] mb-1.5">
                          <span>Approvals</span>
                          <span className="font-mono font-medium text-[#111111] tabular-nums">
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
                                className={`h-1.5 rounded-[2px] ${
                                  st === 'APPROVED'
                                    ? 'bg-[#346538]'
                                    : st === 'REJECTED'
                                    ? 'bg-[#9F2F2D]'
                                    : isCur
                                    ? 'bg-[#D4A017]'
                                    : 'bg-[#EAEAEA]'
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
                          className="inline-flex items-center gap-1.5 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] text-[#FFFFFF] text-xs font-medium px-3.5 py-2 rounded-[6px] transition cursor-pointer"
                        >
                          Review
                          <IconArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {user.role === 'CONVENER' && canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditEvent(ev)}
                          className="inline-flex items-center gap-1.5 bg-[#FBF3DB] hover:bg-[#F5E9C3] text-[#956400] border border-[#EFE3BE] text-xs font-medium px-3.5 py-2 rounded-[6px] transition cursor-pointer"
                        >
                          <IconPencil className="w-3.5 h-3.5" />
                          {ev.status === 'REJECTED' ? 'Edit & Reapply' : 'Edit'}
                        </button>
                      )}

                      {user.role === 'CONVENER' && !canEdit && (
                        <span
                          title="Edit blocked after HOS approval"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#787774] bg-[#F7F6F3] border border-[#EAEAEA] px-2.5 py-1.5 rounded-[6px]"
                        >
                          <IconLock className="w-3 h-3" />
                          Locked
                        </span>
                      )}

                      {!canReview && user.role !== 'CONVENER' && (
                        <button
                          type="button"
                          onClick={() => onViewEvent(ev)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#2F3437] hover:text-[#111111] px-3 py-1.5 rounded-[6px] border border-[#EAEAEA] bg-[#FFFFFF] hover:bg-[#F7F6F3] transition cursor-pointer"
                        >
                          Open
                          <IconArrowUpRight className="w-3.5 h-3.5" />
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
