import type { ApprovalRole, EventRecord, EventStatus, ProformaData, Role } from './types';

export const APPROVAL_ROLES: ApprovalRole[] = [
  'HOS',
  'IIC',
  'IQAC',
  'PVC',
  'VC',
];

export const ALL_ROLES: Role[] = [
  'CONVENER',
  'HOS',
  'IIC',
  'IQAC',
  'PVC',
  'VC',
  'ADMIN',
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
  ADMIN: {
    label: 'Portal Administrator',
    shortLabel: 'Admin',
    sectionTitle: 'System Administration',
    defaultTitle: 'Portal Administrator',
  },
};

export const STATUS_META: Record<
  EventStatus,
  { label: string; badgeClass: string; pendingRole: ApprovalRole | null }
> = {
  PENDING_HOS: {
    label: 'Pending HOS',
    badgeClass: 'bg-[#FBF3DB] text-[#956400] border-[#EFE3BE]',
    pendingRole: 'HOS',
  },
  PENDING_IIC: {
    label: 'Pending IIC',
    badgeClass: 'bg-[#E1F3FE] text-[#1F6C9F] border-[#C6E5FA]',
    pendingRole: 'IIC',
  },
  PENDING_IQAC: {
    label: 'Pending IQAC',
    badgeClass: 'bg-[#E1F3FE] text-[#1F6C9F] border-[#C6E5FA]',
    pendingRole: 'IQAC',
  },
  PENDING_PVC: {
    label: 'Pending PVC',
    badgeClass: 'bg-[#FBF3DB] text-[#956400] border-[#EFE3BE]',
    pendingRole: 'PVC',
  },
  PENDING_VC: {
    label: 'Pending VC',
    badgeClass: 'bg-[#E1F3FE] text-[#1F6C9F] border-[#C6E5FA]',
    pendingRole: 'VC',
  },
  APPROVED: {
    label: 'Approved',
    badgeClass: 'bg-[#EDF3EC] text-[#346538] border-[#D4E5D2]',
    pendingRole: null,
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass: 'bg-[#FDEBEC] text-[#9F2F2D] border-[#F6D2D4]',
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
): ApprovalRole | null {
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
 * is currently at their stage. Convener and Admin can NEVER approve/reject.
 */
export function canRoleReviewEvent(
  event: Pick<EventRecord, 'status'>,
  userRole: Role
): boolean {
  if (userRole === 'CONVENER' || userRole === 'ADMIN') return false;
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
