import type { EventRecord, EventStatus, ProformaData, Role } from './types';

export const APPROVAL_ROLES: Exclude<Role, 'CONVENER'>[] = [
  'HOS',
  'IIC',
  'IQAC',
  'PVC',
  'VC',
];

export const ROLE_META: Record<
  Role,
  { label: string; shortLabel: string; sectionTitle: string; defaultTitle: string }
> = {
  CONVENER: {
    label: 'Event Convener',
    shortLabel: 'Convener',
    sectionTitle: 'Organizer / Event Convener',
    defaultTitle: 'Faculty / Event Convener',
  },
  HOS: {
    label: 'Head of School (HOS)',
    shortLabel: 'HOS',
    sectionTitle: 'Head of School Endorsement',
    defaultTitle: 'Head of School',
  },
  IIC: {
    label: 'Convener, IIC',
    shortLabel: 'IIC Convener',
    sectionTitle: "9A. IIC (Institution's Innovation Council) Review",
    defaultTitle: 'Dr. Pooja Gupta',
  },
  IQAC: {
    label: 'Assistant Director, IQAC',
    shortLabel: 'IQAC',
    sectionTitle: '9B. IQAC Review',
    defaultTitle: 'Dr. Kapil Saini',
  },
  PVC: {
    label: 'Pro Vice Chancellor (PVC)',
    shortLabel: 'PVC',
    sectionTitle: '9C. Academic Review & Approval',
    defaultTitle: 'Pro Vice Chancellor',
  },
  VC: {
    label: 'Vice Chancellor (VC)',
    shortLabel: 'VC',
    sectionTitle: '9D. Final Approval',
    defaultTitle: 'Vice Chancellor',
  },
};

export const STATUS_META: Record<
  EventStatus,
  { label: string; badgeClass: string; pendingRole: Exclude<Role, 'CONVENER'> | null }
> = {
  PENDING_HOS: {
    label: 'Pending HOS Approval',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    pendingRole: 'HOS',
  },
  PENDING_IIC: {
    label: 'Pending IIC Convener',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    pendingRole: 'IIC',
  },
  PENDING_IQAC: {
    label: 'Pending IQAC Review',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    pendingRole: 'IQAC',
  },
  PENDING_PVC: {
    label: 'Pending PVC Approval',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
    pendingRole: 'PVC',
  },
  PENDING_VC: {
    label: 'Pending VC Final Approval',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
    pendingRole: 'VC',
  },
  APPROVED: {
    label: 'Approved',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    pendingRole: null,
  },
  REJECTED: {
    label: 'Rejected — Action Required',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    pendingRole: null,
  },
};

export function getNextStatusOnApprove(
  currentStatus: EventStatus
): EventStatus | null {
  switch (currentStatus) {
    case 'PENDING_HOS':
      return 'PENDING_IIC';
    case 'PENDING_IIC':
      return 'PENDING_IQAC';
    case 'PENDING_IQAC':
      return 'PENDING_PVC';
    case 'PENDING_PVC':
      return 'PENDING_VC';
    case 'PENDING_VC':
      return 'APPROVED';
    default:
      return null;
  }
}

export function getExpectedRoleForStatus(
  status: EventStatus
): Exclude<Role, 'CONVENER'> | null {
  return STATUS_META[status].pendingRole;
}

/**
 * Convener can edit an event ONLY if:
 * 1. They are the Convener (and owner/convener role)
 * 2. Either the event is REJECTED (by HOS or anyone else), OR HOS has NOT approved it yet (status === 'PENDING_HOS' && !event.hosApproved)
 * Once HOS approves, edit is BLOCKED unless a subsequent authority rejects it.
 */
export function canConvenerEditEvent(
  event: Pick<EventRecord, 'status' | 'hosApproved'>,
  userRole: Role
): boolean {
  if (userRole !== 'CONVENER') return false;
  if (event.status === 'REJECTED') return true;
  if (event.status === 'PENDING_HOS' && !event.hosApproved) return true;
  return false;
}

/**
 * Only HOS, IIC, IQAC, PVC, VC can approve/reject, and only when the event
 * is currently at their stage. Convener can NEVER approve/reject.
 */
export function canRoleReviewEvent(
  event: Pick<EventRecord, 'status'>,
  userRole: Role
): boolean {
  if (userRole === 'CONVENER') return false;
  const expectedRole = getExpectedRoleForStatus(event.status);
  return expectedRole === userRole;
}

export function createEmptyProforma(convenerName = ''): ProformaData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    schoolDepartment: '',
    eventTitle: '',
    eventCategory: '',
    eventSubCategory: '',
    proposedDates: '',
    venue: '',
    startTime: '',
    endTime: '',
    totalHoursDays: '',
    mode: 'Offline',
    targetAudience: ['Students'],
    expectedParticipants: '',
    registrationFeeType: 'Free',
    registrationFeeAmount: '',
    organizingTeam: [
      { role: 'Organizing Coordinator', name: '', departmentDesignation: '' },
      { role: 'Co-Coordinator', name: '', departmentDesignation: '' },
      { role: 'Student Convenor', name: '', departmentDesignation: '' },
      { role: 'Faculty In-Charge', name: '', departmentDesignation: '' },
      { role: 'Supporting Members', name: '', departmentDesignation: '' },
    ],
    objectives: '',
    expectedOutcomes: '',
    sdgLink: '',
    sdgNumbers: '',
    sdgTitle: '',
    budgetItems: [
      { sNo: 1, budgetHead: '', estimatedAmount: '', sourceOfFunding: '', remarks: '' },
      { sNo: 2, budgetHead: '', estimatedAmount: '', sourceOfFunding: '', remarks: '' },
      { sNo: 3, budgetHead: '', estimatedAmount: '', sourceOfFunding: '', remarks: '' },
      { sNo: 4, budgetHead: '', estimatedAmount: '', sourceOfFunding: '', remarks: '' },
      { sNo: 5, budgetHead: '', estimatedAmount: '', sourceOfFunding: '', remarks: '' },
    ],
    resourcePersons: [
      { name: '', designationOrganisation: '', role: '', contactEmail: '' },
      { name: '', designationOrganisation: '', role: '', contactEmail: '' },
    ],
    industryOrganisation: '',
    collaborationNature: ['NA'],
    mouReferenceNo: '',
    documentationChecklist: [
      { document: 'Detailed Event Plan / Schedule', attached: 'No', remarks: '' },
      { document: 'Speaker / Resource Person Profile', attached: 'No', remarks: '' },
      { document: 'Budget Justification', attached: 'No', remarks: '' },
      { document: 'Registration / Brochure Draft', attached: 'No', remarks: '' },
      { document: 'MoU Copy (if applicable)', attached: 'No', remarks: '' },
      { document: 'SDG Mapping Sheet (for SDG events)', attached: 'No', remarks: '' },
      {
        document: 'Innovation Charter / Problem Statement (for MIC/Hackathon)',
        attached: 'No',
        remarks: '',
      },
      { document: 'Research Agenda (for Research events)', attached: 'No', remarks: '' },
    ],
    venueRequired: 'Yes',
    preferredVenue: '',
    venueBookingFrom: '',
    venueBookingTo: '',
    venueExpectedParticipants: '',
    venueSetupRequirements: '',
    organizerName: convenerName,
    organizerSignature: convenerName,
    organizerDate: today,
  };
}
