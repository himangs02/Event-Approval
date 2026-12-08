import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth';
import type {
  ApprovalHistoryEntry,
  EventRecord,
  EventStatus,
  ProformaData,
  Role,
  StageApproval,
  User,
} from './types';
import { APPROVAL_ROLES } from './workflow';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'event-approval.db');

let dbInstance: DatabaseSync | null = null;

function createInitialStages(): Record<Exclude<Role, 'CONVENER'>, StageApproval> {
  return {
    HOS: { role: 'HOS', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    IIC: { role: 'IIC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    IQAC: { role: 'IQAC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    PVC: { role: 'PVC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    VC: { role: 'VC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
  };
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      designation TEXT NOT NULL,
      department TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT UNIQUE NOT NULL,
      convener_id INTEGER NOT NULL,
      convener_name TEXT NOT NULL,
      status TEXT NOT NULL,
      cycle INTEGER NOT NULL DEFAULT 1,
      rejected_by_role TEXT,
      rejected_remark TEXT,
      hos_approved INTEGER NOT NULL DEFAULT 0,
      proforma_json TEXT NOT NULL,
      stages_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (convener_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS approval_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      cycle INTEGER NOT NULL,
      actor_role TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      action TEXT NOT NULL,
      remark TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );
  `);

  seedInitialData(db);
  dbInstance = db;
  return db;
}

function seedInitialData(db: DatabaseSync) {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as {
    count: number;
  };
  if (countRow.count > 0) return;

  const defaultUsers: Array<{
    email: string;
    password: string;
    name: string;
    role: Role;
    designation: string;
    department: string;
  }> = [
    {
      email: 'convener@geeta.edu.in',
      password: 'pass123',
      name: 'Dr. Rohan Mehta',
      role: 'CONVENER',
      designation: 'Associate Professor & Event Convener',
      department: 'School of Computer Science & Engineering',
    },
    {
      email: 'hos@geeta.edu.in',
      password: 'pass123',
      name: 'Prof. (Dr.) A. K. Verma',
      role: 'HOS',
      designation: 'Head of School (HOS)',
      department: 'School of Computer Science & Engineering',
    },
    {
      email: 'iic@geeta.edu.in',
      password: 'pass123',
      name: 'Dr. Pooja Gupta',
      role: 'IIC',
      designation: 'Convener, IIC',
      department: "Institution's Innovation Council (IIC)",
    },
    {
      email: 'iqac@geeta.edu.in',
      password: 'pass123',
      name: 'Dr. Kapil Saini',
      role: 'IQAC',
      designation: 'Assistant Director, IQAC',
      department: 'Internal Quality Assurance Cell (IQAC)',
    },
    {
      email: 'pvc@geeta.edu.in',
      password: 'pass123',
      name: 'Prof. (Dr.) R. S. Chauhan',
      role: 'PVC',
      designation: 'Pro Vice Chancellor',
      department: 'Academic Affairs, Geeta University',
    },
    {
      email: 'vc@geeta.edu.in',
      password: 'pass123',
      name: 'Prof. (Dr.) V. K. Garg',
      role: 'VC',
      designation: 'Vice Chancellor',
      department: 'Office of the Vice Chancellor, Geeta University',
    },
  ];

  const insertUser = db.prepare(
    'INSERT INTO users (email, password_hash, name, role, designation, department) VALUES (?, ?, ?, ?, ?, ?)'
  );

  for (const u of defaultUsers) {
    insertUser.run(
      u.email,
      hashPassword(u.password),
      u.name,
      u.role,
      u.designation,
      u.department
    );
  }

  const convener = db
    .prepare('SELECT id, name FROM users WHERE role = ? LIMIT 1')
    .get('CONVENER') as { id: number; name: string };

  const now = new Date().toISOString();
  const sampleProforma: ProformaData = {
    schoolDepartment: 'School of Computer Science & Engineering',
    eventTitle: 'NexHack 2.0 — National Level 24-Hour Hackathon',
    eventCategory: 'Hackathon / Innovation & Entrepreneurship',
    eventSubCategory: 'MIC / IIC Innovation Challenge',
    proposedDates: '2026-12-22 to 2026-12-23',
    venue: 'Main Auditorium & Innovation Lab, Block A',
    startTime: '09:00',
    endTime: '17:00',
    totalHoursDays: '24 Hours / 2 Days',
    mode: 'Offline',
    targetAudience: ['Students', 'Industry', 'External Participants'],
    expectedParticipants: '250',
    registrationFeeType: 'Paid',
    registrationFeeAmount: '300',
    organizingTeam: [
      {
        role: 'Organizing Coordinator',
        name: 'Dr. Rohan Mehta',
        departmentDesignation: 'CSE / Associate Professor',
      },
      {
        role: 'Co-Coordinator',
        name: 'Ms. Priya Sharma',
        departmentDesignation: 'CSE / Assistant Professor',
      },
      {
        role: 'Student Convenor',
        name: 'Aarav Bansal',
        departmentDesignation: 'B.Tech CSE (3rd Year)',
      },
      {
        role: 'Faculty In-Charge',
        name: 'Mr. Vikramjit Singh',
        departmentDesignation: 'CSE / Assistant Professor',
      },
      {
        role: 'Supporting Members',
        name: 'Tech Club & IIC Student Core Team',
        departmentDesignation: 'School of CSE',
      },
    ],
    objectives:
      'To foster a culture of innovation, rapid prototyping, and problem-solving among engineering students on real-world industry and SDG challenges.',
    expectedOutcomes:
      '25+ working software/hardware prototypes, industry mentorship connections, and shortlisting of top 5 teams for Smart India Hackathon / IIC Regional Meet.',
    sdgLink: 'SDG 4 (Quality Education), SDG 9 (Industry, Innovation & Infrastructure)',
    sdgNumbers: 'SDG 4, SDG 9',
    sdgTitle: 'Quality Education & Industry Innovation',
    budgetItems: [
      {
        sNo: 1,
        budgetHead: 'Cash Prizes & Trophies',
        estimatedAmount: '25000',
        sourceOfFunding: 'University Event Grant',
        remarks: '1st, 2nd, 3rd positions',
      },
      {
        sNo: 2,
        budgetHead: 'Refreshments & Hospitality',
        estimatedAmount: '18000',
        sourceOfFunding: 'Registration Fee Pool',
        remarks: 'Participants & Jury',
      },
      {
        sNo: 3,
        budgetHead: 'Banners, Certificates & Kits',
        estimatedAmount: '7000',
        sourceOfFunding: 'University Event Grant',
        remarks: 'Printing & stationery',
      },
      {
        sNo: 4,
        budgetHead: 'Jury Honorarium & Travel',
        estimatedAmount: '10000',
        sourceOfFunding: 'Industry Sponsor',
        remarks: '2 External Judges',
      },
      {
        sNo: 5,
        budgetHead: '',
        estimatedAmount: '',
        sourceOfFunding: '',
        remarks: '',
      },
    ],
    resourcePersons: [
      {
        name: 'Mr. Ankur Jain',
        designationOrganisation: 'Principal Architect, TechNova Pvt. Ltd.',
        role: 'Chief Guest & Jury Chair',
        contactEmail: 'ankur.jain@technova.example.com',
      },
      {
        name: 'Ms. Neha Kapoor',
        designationOrganisation: 'Senior Product Manager, CloudScale India',
        role: 'Industry Mentor & Judge',
        contactEmail: 'neha.k@cloudscale.example.com',
      },
    ],
    industryOrganisation: 'TechNova Pvt. Ltd. & CloudScale India',
    collaborationNature: ['Knowledge Partner', 'Technical Support'],
    mouReferenceNo: 'GU/MOU/2025/CS-14',
    documentationChecklist: [
      {
        document: 'Detailed Event Plan / Schedule',
        attached: 'Yes',
        remarks: '24-hr minute-to-minute schedule ready',
      },
      {
        document: 'Speaker / Resource Person Profile',
        attached: 'Yes',
        remarks: 'Profiles attached in folder',
      },
      {
        document: 'Budget Justification',
        attached: 'Yes',
        remarks: 'Itemized breakdown included',
      },
      {
        document: 'Registration / Brochure Draft',
        attached: 'Yes',
        remarks: 'Draft reviewed by Dept',
      },
      {
        document: 'MoU Copy (if applicable)',
        attached: 'Yes',
        remarks: 'GU/MOU/2025/CS-14',
      },
      {
        document: 'SDG Mapping Sheet (for SDG events)',
        attached: 'Yes',
        remarks: 'Mapped to SDG 4 & 9',
      },
      {
        document: 'Innovation Charter / Problem Statement (for MIC/Hackathon)',
        attached: 'Yes',
        remarks: '8 problem statements finalized',
      },
      {
        document: 'Research Agenda (for Research events)',
        attached: 'No',
        remarks: 'Not applicable (Hackathon)',
      },
    ],
    venueRequired: 'Yes',
    preferredVenue: 'Main Auditorium & Innovation Lab (Block A)',
    venueBookingFrom: '2026-12-22 08:00',
    venueBookingTo: '2026-12-23 18:00',
    venueExpectedParticipants: '250',
    venueSetupRequirements:
      'Seating for 250, stage & podium, dual projectors, wireless mics, high-speed Wi-Fi, and 24-hour power backup.',
    organizerName: convener.name,
    organizerSignature: convener.name,
    organizerDate: now.slice(0, 10),
  };

  const insertEvent = db.prepare(`
    INSERT INTO events (
      reference_code, convener_id, convener_name, status, cycle,
      rejected_by_role, rejected_remark, hos_approved,
      proforma_json, stages_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const res = insertEvent.run(
    'GU-EVT-2026-001',
    convener.id,
    convener.name,
    'PENDING_HOS',
    1,
    null,
    null,
    0,
    JSON.stringify(sampleProforma),
    JSON.stringify(createInitialStages()),
    now,
    now
  );

  db.prepare(`
    INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    Number(res.lastInsertRowid),
    1,
    'CONVENER',
    convener.name,
    'SUBMITTED',
    'Initial proforma submitted for HOS and competent authority approvals.',
    now
  );
}

export function getUserByEmail(email: string): (User & { passwordHash: string }) | null {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, email, password_hash, name, role, designation, department FROM users WHERE lower(email) = lower(?)'
    )
    .get(email.trim()) as
    | {
        id: number;
        email: string;
        password_hash: string;
        name: string;
        role: Role;
        designation: string;
        department: string;
      }
    | undefined;

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    name: row.name,
    role: row.role,
    designation: row.designation,
    department: row.department,
  };
}

export function listDemoUsers(): User[] {
  const db = getDb();
  return db
    .prepare('SELECT id, email, name, role, designation, department FROM users ORDER BY id ASC')
    .all() as unknown as User[];
}

function mapEventRow(row: Record<string, unknown>, history: ApprovalHistoryEntry[]): EventRecord {
  return {
    id: Number(row.id),
    referenceCode: String(row.reference_code),
    convenerId: Number(row.convener_id),
    convenerName: String(row.convener_name),
    status: row.status as EventStatus,
    cycle: Number(row.cycle),
    rejectedByRole: (row.rejected_by_role as Role | null) ?? null,
    rejectedRemark: (row.rejected_remark as string | null) ?? null,
    hosApproved: Boolean(row.hos_approved),
    proforma: JSON.parse(String(row.proforma_json)) as ProformaData,
    stages: JSON.parse(String(row.stages_json)) as Record<
      Exclude<Role, 'CONVENER'>,
      StageApproval
    >,
    history,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listEvents(): EventRecord[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM events ORDER BY updated_at DESC').all() as Record<
    string,
    unknown
  >[];
  const historyRows = db
    .prepare('SELECT * FROM approval_history ORDER BY created_at ASC, id ASC')
    .all() as Record<string, unknown>[];

  const historyByEvent = new Map<number, ApprovalHistoryEntry[]>();
  for (const h of historyRows) {
    const eventId = Number(h.event_id);
    const list = historyByEvent.get(eventId) ?? [];
    list.push({
      id: Number(h.id),
      eventId,
      cycle: Number(h.cycle),
      actorRole: h.actor_role as Role,
      actorName: String(h.actor_name),
      action: h.action as ApprovalHistoryEntry['action'],
      remark: String(h.remark),
      createdAt: String(h.created_at),
    });
    historyByEvent.set(eventId, list);
  }

  return rows.map((r) => mapEventRow(r, historyByEvent.get(Number(r.id)) ?? []));
}

export function getEventById(id: number): EventRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  const historyRows = db
    .prepare('SELECT * FROM approval_history WHERE event_id = ? ORDER BY created_at ASC, id ASC')
    .all(id) as Record<string, unknown>[];

  const history: ApprovalHistoryEntry[] = historyRows.map((h) => ({
    id: Number(h.id),
    eventId: Number(h.event_id),
    cycle: Number(h.cycle),
    actorRole: h.actor_role as Role,
    actorName: String(h.actor_name),
    action: h.action as ApprovalHistoryEntry['action'],
    remark: String(h.remark),
    createdAt: String(h.created_at),
  }));

  return mapEventRow(row, history);
}

export function createEvent(convener: User, proforma: ProformaData): EventRecord {
  const db = getDb();
  const now = new Date().toISOString();
  const countRow = db.prepare('SELECT COUNT(*) as count FROM events').get() as {
    count: number;
  };
  const nextNum = String(countRow.count + 1).padStart(3, '0');
  const year = new Date().getFullYear();
  const referenceCode = `GU-EVT-${year}-${nextNum}`;

  const stages = createInitialStages();
  const res = db
    .prepare(
      `INSERT INTO events (
        reference_code, convener_id, convener_name, status, cycle,
        rejected_by_role, rejected_remark, hos_approved,
        proforma_json, stages_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      referenceCode,
      convener.id,
      convener.name,
      'PENDING_HOS',
      1,
      null,
      null,
      0,
      JSON.stringify(proforma),
      JSON.stringify(stages),
      now,
      now
    );

  const eventId = Number(res.lastInsertRowid);
  db.prepare(
    `INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    eventId,
    1,
    'CONVENER',
    convener.name,
    'SUBMITTED',
    'Submitted Event Approval Proforma for HOS review.',
    now
  );

  return getEventById(eventId)!;
}

export function updateAndReapplyEvent(
  eventId: number,
  convener: User,
  proforma: ProformaData,
  resubmitRemark?: string
): EventRecord {
  const db = getDb();
  const existing = getEventById(eventId);
  if (!existing) {
    throw new Error('Event not found');
  }

  const now = new Date().toISOString();
  const wasRejected = existing.status === 'REJECTED';
  const nextCycle = wasRejected ? existing.cycle + 1 : existing.cycle;
  const stages = wasRejected ? createInitialStages() : existing.stages;
  const action = wasRejected ? 'REAPPLIED' : 'SUBMITTED';
  const remark =
    resubmitRemark?.trim() ||
    (wasRejected
      ? 'Edited proforma based on rejection feedback and reapplied to HOS for approval.'
      : 'Updated Event Approval Proforma while pending HOS review.');

  db.prepare(
    `UPDATE events
     SET status = 'PENDING_HOS',
         cycle = ?,
         rejected_by_role = NULL,
         rejected_remark = NULL,
         hos_approved = 0,
         proforma_json = ?,
         stages_json = ?,
         updated_at = ?
     WHERE id = ?`
  ).run(nextCycle, JSON.stringify(proforma), JSON.stringify(stages), now, eventId);

  db.prepare(
    `INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(eventId, nextCycle, 'CONVENER', convener.name, action, remark, now);

  return getEventById(eventId)!;
}

export function recordApprovalDecision(
  eventId: number,
  reviewer: User,
  decision: 'APPROVE' | 'REJECT',
  remark: string,
  nextStatus: EventStatus
): EventRecord {
  const db = getDb();
  const existing = getEventById(eventId);
  if (!existing) {
    throw new Error('Event not found');
  }

  if (reviewer.role === 'CONVENER') {
    throw new Error('Convener cannot approve or reject events');
  }

  const now = new Date().toISOString();
  const stages = { ...existing.stages };
  const roleKey = reviewer.role as Exclude<Role, 'CONVENER'>;

  stages[roleKey] = {
    role: roleKey,
    status: decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    reviewerName: reviewer.name,
    remark: remark.trim(),
    actionAt: now,
  };

  // Ensure any subsequent stages remain PENDING
  if (decision === 'APPROVE') {
    const roleIdx = APPROVAL_ROLES.indexOf(roleKey);
    for (let i = roleIdx + 1; i < APPROVAL_ROLES.length; i++) {
      const laterRole = APPROVAL_ROLES[i];
      stages[laterRole] = {
        ...stages[laterRole],
        status: 'PENDING',
      };
    }
  }

  const hosApproved =
    decision === 'REJECT' ? 0 : reviewer.role === 'HOS' || existing.hosApproved ? 1 : 0;

  db.prepare(
    `UPDATE events
     SET status = ?,
         rejected_by_role = ?,
         rejected_remark = ?,
         hos_approved = ?,
         stages_json = ?,
         updated_at = ?
     WHERE id = ?`
  ).run(
    decision === 'REJECT' ? 'REJECTED' : nextStatus,
    decision === 'REJECT' ? reviewer.role : null,
    decision === 'REJECT' ? remark.trim() : null,
    hosApproved,
    JSON.stringify(stages),
    now,
    eventId
  );

  db.prepare(
    `INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    eventId,
    existing.cycle,
    reviewer.role,
    reviewer.name,
    decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    remark.trim(),
    now
  );

  return getEventById(eventId)!;
}
