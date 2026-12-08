export type Role = 'CONVENER' | 'HOS' | 'IIC' | 'IQAC' | 'PVC' | 'VC' | 'ADMIN';

export type ApprovalRole = 'HOS' | 'IIC' | 'IQAC' | 'PVC' | 'VC';

export type EventStatus =
  | 'PENDING_HOS'
  | 'PENDING_IIC'
  | 'PENDING_IQAC'
  | 'PENDING_PVC'
  | 'PENDING_VC'
  | 'APPROVED'
  | 'REJECTED';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  designation: string;
  department: string;
}

export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
}

export interface OrganizingTeamMember {
  role: string;
  name: string;
  departmentDesignation: string;
}

export interface BudgetItem {
  sNo: number;
  budgetHead: string;
  estimatedAmount: string;
  sourceOfFunding: string;
  remarks: string;
}

export interface ResourcePerson {
  name: string;
  designationOrganisation: string;
  role: string;
  contactEmail: string;
}

export interface DocumentationChecklistItem {
  document: string;
  attached: 'Yes' | 'No';
  remarks: string;
}

export interface ProformaData {
  // Section 1: Event Details
  schoolDepartment: string;
  eventTitle: string;
  eventCategory: string;
  eventSubCategory: string;
  proposedDates: string;
  venue: string;
  startTime: string;
  endTime: string;
  totalHoursDays: string;
  mode: 'Online' | 'Offline' | 'Hybrid';
  targetAudience: string[];
  expectedParticipants: string;
  registrationFeeType: 'Free' | 'Paid';
  registrationFeeAmount: string;

  // Section 2: Organizing Team
  organizingTeam: OrganizingTeamMember[];

  // Section 3: Objectives & Expected Outcomes
  objectives: string;
  expectedOutcomes: string;
  sdgLink: string;
  sdgNumbers: string;
  sdgTitle: string;

  // Section 4: Budget Estimate
  budgetItems: BudgetItem[];

  // Section 5: Resource Persons / Speakers / Judges
  resourcePersons: ResourcePerson[];

  // Section 6: Industry / External Collaboration
  industryOrganisation: string;
  collaborationNature: string[];
  mouReferenceNo: string;

  // Section 7: Documentation Checklist
  documentationChecklist: DocumentationChecklistItem[];

  // Section 8: Venue Booking Requirement
  venueRequired: 'Yes' | 'No';
  preferredVenue: string;
  venueBookingFrom: string;
  venueBookingTo: string;
  venueExpectedParticipants: string;
  venueSetupRequirements: string;

  // Declaration by Organizer
  organizerName: string;
  organizerSignature: string;
  organizerDate: string;
}

export interface StageApproval {
  role: ApprovalRole;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewerName: string | null;
  remark: string | null;
  actionAt: string | null;
}

export interface ApprovalHistoryEntry {
  id: number;
  eventId: number;
  cycle: number;
  actorRole: Role;
  actorName: string;
  action: 'SUBMITTED' | 'REAPPLIED' | 'APPROVED' | 'REJECTED';
  remark: string;
  createdAt: string;
}

export interface EventRecord {
  id: number;
  referenceCode: string;
  convenerId: number;
  convenerName: string;
  status: EventStatus;
  cycle: number;
  rejectedByRole: Role | null;
  rejectedRemark: string | null;
  hosApproved: boolean;
  proforma: ProformaData;
  stages: Record<ApprovalRole, StageApproval>;
  history: ApprovalHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}
