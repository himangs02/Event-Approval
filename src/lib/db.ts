import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { hashPassword } from './auth';
import { decryptJson, decryptText, encryptJson, encryptText } from './crypto';
import type {
  ApprovalHistoryEntry,
  ApprovalRole,
  EventRecord,
  EventStatus,
  ProformaData,
  Role,
  SmtpSettings,
  StageApproval,
  User,
} from './types';
import { PARALLEL_APPROVAL_ROLES } from './workflow';

let poolInstance: Pool | null = null;
let initPromise: Promise<void> | null = null;

function createInitialStages(): Record<ApprovalRole, StageApproval> {
  return {
    HOS: { role: 'HOS', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    IIC: { role: 'IIC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    IQAC: { role: 'IQAC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    PVC: { role: 'PVC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
    VC: { role: 'VC', status: 'PENDING', reviewerName: null, remark: null, actionAt: null },
  };
}

function getPool(): Pool {
  if (poolInstance) return poolInstance;

  const host = process.env.MYSQL_HOST || 'localhost';
  const port = Number(process.env.MYSQL_PORT || '3306');
  const database = process.env.MYSQL_DATABASE || 'u232028417_eventproforma';
  const user = process.env.MYSQL_USER || 'u232028417_eventproforma';
  const password = process.env.MYSQL_PASSWORD || '';
  const useSsl = process.env.MYSQL_SSL === 'true';

  poolInstance = mysql.createPool({
    host,
    port,
    database,
    user,
    password,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  return poolInstance;
}

async function ensureSchema(): Promise<Pool> {
  const pool = getPool();
  if (!initPromise) {
    initPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          email VARCHAR(255) NOT NULL UNIQUE,
          password_hash VARCHAR(255) NOT NULL,
          name VARCHAR(255) NOT NULL,
          role VARCHAR(32) NOT NULL,
          designation VARCHAR(255) NOT NULL,
          department VARCHAR(255) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
          id INT AUTO_INCREMENT PRIMARY KEY,
          reference_code VARCHAR(64) NOT NULL UNIQUE,
          convener_id INT NOT NULL,
          convener_name VARCHAR(255) NOT NULL,
          status VARCHAR(32) NOT NULL,
          cycle INT NOT NULL DEFAULT 1,
          rejected_by_role VARCHAR(32) NULL,
          rejected_remark TEXT NULL,
          hos_approved TINYINT(1) NOT NULL DEFAULT 0,
          proforma_json LONGTEXT NOT NULL,
          stages_json LONGTEXT NOT NULL,
          created_at VARCHAR(40) NOT NULL,
          updated_at VARCHAR(40) NOT NULL,
          CONSTRAINT fk_events_convener FOREIGN KEY (convener_id) REFERENCES users(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS approval_history (
          id INT AUTO_INCREMENT PRIMARY KEY,
          event_id INT NOT NULL,
          cycle INT NOT NULL,
          actor_role VARCHAR(32) NOT NULL,
          actor_name VARCHAR(255) NOT NULL,
          action VARCHAR(32) NOT NULL,
          remark TEXT NOT NULL,
          created_at VARCHAR(40) NOT NULL,
          CONSTRAINT fk_history_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS password_reset_otps (
          id INT AUTO_INCREMENT PRIMARY KEY,
          email VARCHAR(255) NOT NULL,
          otp_hash VARCHAR(128) NOT NULL,
          expires_at VARCHAR(40) NOT NULL,
          attempts INT NOT NULL DEFAULT 0,
          used TINYINT(1) NOT NULL DEFAULT 0,
          created_at VARCHAR(40) NOT NULL,
          INDEX idx_otp_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS smtp_settings (
          id TINYINT PRIMARY KEY,
          host VARCHAR(255) NOT NULL DEFAULT '',
          port INT NOT NULL DEFAULT 587,
          secure TINYINT(1) NOT NULL DEFAULT 0,
          user VARCHAR(255) NOT NULL DEFAULT '',
          pass TEXT NOT NULL,
          from_email VARCHAR(255) NOT NULL DEFAULT '',
          updated_at VARCHAR(40) NOT NULL DEFAULT ''
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // Bootstrap default role accounts if missing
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
        {
          email: 'admin@geeta.edu.in',
          password: 'admin123',
          name: 'System Administrator',
          role: 'ADMIN',
          designation: 'Portal Administrator',
          department: 'IT & Academic Governance',
        },
      ];

      for (const u of defaultUsers) {
        await pool.query(
          'INSERT IGNORE INTO users (email, password_hash, name, role, designation, department) VALUES (?, ?, ?, ?, ?, ?)',
          [
            u.email,
            hashPassword(u.password),
            u.name,
            u.role,
            u.designation,
            u.department,
          ]
        );
      }

      // Bootstrap default encrypted SMTP settings if none saved yet
      const [smtpRows] = await pool.query<RowDataPacket[]>(
        'SELECT id FROM smtp_settings WHERE id = 1 LIMIT 1'
      );
      if (smtpRows.length === 0) {
        await pool.query(
          `INSERT INTO smtp_settings (id, host, port, secure, user, pass, from_email, updated_at)
           VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
          [
            'smtp.gmail.com',
            587,
            0,
            'himangshu.intern@geetauniversity.edu.in',
            encryptText('rvyvnhstryhmlwcy'),
            'himangshu.intern@geetauniversity.edu.in',
            new Date().toISOString(),
          ]
        );
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return pool;
}

export async function getUserByEmail(
  email: string
): Promise<(User & { passwordHash: string }) | null> {
  const pool = await ensureSchema();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, email, password_hash, name, role, designation, department FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
    [email.trim()]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    name: String(row.name),
    role: row.role as Role,
    designation: String(row.designation),
    department: String(row.department),
  };
}

export async function getUserById(id: number): Promise<User | null> {
  const pool = await ensureSchema();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, email, name, role, designation, department FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role as Role,
    designation: String(row.designation),
    department: String(row.department),
  };
}

export async function listUsers(): Promise<User[]> {
  const pool = await ensureSchema();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, email, name, role, designation, department FROM users ORDER BY id ASC'
  );
  return rows.map((row) => ({
    id: Number(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role as Role,
    designation: String(row.designation),
    department: String(row.department),
  }));
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  role: Role;
  designation: string;
  department: string;
}): Promise<User> {
  const pool = await ensureSchema();
  const existing = await getUserByEmail(input.email);
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const [res] = await pool.query<ResultSetHeader>(
    'INSERT INTO users (email, password_hash, name, role, designation, department) VALUES (?, ?, ?, ?, ?, ?)',
    [
      input.email.trim().toLowerCase(),
      hashPassword(input.password),
      input.name.trim(),
      input.role,
      input.designation.trim(),
      input.department.trim(),
    ]
  );

  const created = await getUserById(Number(res.insertId));
  if (!created) throw new Error('Failed to load created account.');
  return created;
}

export async function deleteUser(id: number): Promise<void> {
  const pool = await ensureSchema();
  const user = await getUserById(id);
  if (!user) {
    throw new Error('Account not found.');
  }

  const [countRows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) as count FROM events WHERE convener_id = ?',
    [id]
  );
  const count = Number(countRows[0]?.count ?? 0);
  if (count > 0) {
    throw new Error(
      'Cannot remove this account because it has submitted event proformas.'
    );
  }

  await pool.query('DELETE FROM users WHERE id = ?', [id]);
}

export async function updateUserPassword(
  id: number,
  newPassword: string
): Promise<void> {
  const pool = await ensureSchema();
  const user = await getUserById(id);
  if (!user) {
    throw new Error('Account not found.');
  }
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
    hashPassword(newPassword),
    id,
  ]);
}

export async function updateUserPasswordByEmail(
  email: string,
  newPassword: string
): Promise<void> {
  const pool = await ensureSchema();
  const user = await getUserByEmail(email);
  if (!user) {
    throw new Error('Account not found.');
  }
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
    hashPassword(newPassword),
    user.id,
  ]);
}

export async function createPasswordResetOtp(
  email: string,
  otpHash: string,
  expiresAt: string
): Promise<void> {
  const pool = await ensureSchema();
  const normalized = email.trim().toLowerCase();
  const now = new Date().toISOString();

  await pool.query(
    'UPDATE password_reset_otps SET used = 1 WHERE LOWER(email) = ? AND used = 0',
    [normalized]
  );

  await pool.query(
    'INSERT INTO password_reset_otps (email, otp_hash, expires_at, attempts, used, created_at) VALUES (?, ?, ?, 0, 0, ?)',
    [normalized, otpHash, expiresAt, now]
  );
}

export async function verifyAndConsumeOtp(
  email: string,
  otpHash: string
): Promise<{ ok: boolean; error?: string }> {
  const pool = await ensureSchema();
  const normalized = email.trim().toLowerCase();

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, otp_hash, expires_at, attempts FROM password_reset_otps WHERE LOWER(email) = ? AND used = 0 ORDER BY id DESC LIMIT 1',
    [normalized]
  );
  const row = rows[0];

  if (!row) {
    return { ok: false, error: 'No active OTP found. Please request a new code.' };
  }

  if (Date.now() > new Date(String(row.expires_at)).getTime()) {
    await pool.query('UPDATE password_reset_otps SET used = 1 WHERE id = ?', [row.id]);
    return { ok: false, error: 'This OTP has expired. Please request a new code.' };
  }

  if (Number(row.attempts) >= 5) {
    await pool.query('UPDATE password_reset_otps SET used = 1 WHERE id = ?', [row.id]);
    return { ok: false, error: 'Too many invalid attempts. Please request a new OTP.' };
  }

  if (String(row.otp_hash) !== otpHash) {
    await pool.query(
      'UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ?',
      [row.id]
    );
    return { ok: false, error: 'Invalid OTP code. Please check your email and try again.' };
  }

  await pool.query('UPDATE password_reset_otps SET used = 1 WHERE id = ?', [row.id]);
  return { ok: true };
}

export async function getSmtpSettings(): Promise<SmtpSettings> {
  const pool = await ensureSchema();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT host, port, secure, user, pass, from_email FROM smtp_settings WHERE id = 1 LIMIT 1'
  );
  const row = rows[0];

  if (row && String(row.host).trim()) {
    return {
      host: String(row.host),
      port: Number(row.port) || 587,
      secure: Boolean(row.secure),
      user: String(row.user),
      pass: row.pass ? decryptText(String(row.pass)) : '',
      fromEmail: String(row.from_email || row.user),
    };
  }

  return {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    fromEmail: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  };
}

export async function saveSmtpSettings(settings: SmtpSettings): Promise<void> {
  const pool = await ensureSchema();
  const now = new Date().toISOString();
  const encryptedPass = settings.pass ? encryptText(settings.pass) : '';

  await pool.query(
    `INSERT INTO smtp_settings (id, host, port, secure, user, pass, from_email, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       host = VALUES(host),
       port = VALUES(port),
       secure = VALUES(secure),
       user = VALUES(user),
       pass = VALUES(pass),
       from_email = VALUES(from_email),
       updated_at = VALUES(updated_at)`,
    [
      settings.host.trim(),
      Number(settings.port) || 587,
      settings.secure ? 1 : 0,
      settings.user.trim(),
      encryptedPass,
      settings.fromEmail.trim() || settings.user.trim(),
      now,
    ]
  );
}

function mapEventRow(
  row: RowDataPacket,
  history: ApprovalHistoryEntry[]
): EventRecord {
  return {
    id: Number(row.id),
    referenceCode: String(row.reference_code),
    convenerId: Number(row.convener_id),
    convenerName: String(row.convener_name),
    status: row.status as EventStatus,
    cycle: Number(row.cycle),
    rejectedByRole: (row.rejected_by_role as Role | null) ?? null,
    rejectedRemark: row.rejected_remark
      ? decryptText(String(row.rejected_remark))
      : null,
    hosApproved: Boolean(row.hos_approved),
    proforma: decryptJson<ProformaData>(String(row.proforma_json)),
    stages: decryptJson<Record<ApprovalRole, StageApproval>>(
      String(row.stages_json)
    ),
    history,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listEvents(): Promise<EventRecord[]> {
  const pool = await ensureSchema();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM events ORDER BY updated_at DESC'
  );
  const [historyRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM approval_history ORDER BY created_at ASC, id ASC'
  );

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
      remark: decryptText(String(h.remark)),
      createdAt: String(h.created_at),
    });
    historyByEvent.set(eventId, list);
  }

  return rows.map((r) => mapEventRow(r, historyByEvent.get(Number(r.id)) ?? []));
}

export async function getEventById(id: number): Promise<EventRecord | null> {
  const pool = await ensureSchema();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM events WHERE id = ? LIMIT 1',
    [id]
  );
  const row = rows[0];
  if (!row) return null;

  const [historyRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM approval_history WHERE event_id = ? ORDER BY created_at ASC, id ASC',
    [id]
  );

  const history: ApprovalHistoryEntry[] = historyRows.map((h) => ({
    id: Number(h.id),
    eventId: Number(h.event_id),
    cycle: Number(h.cycle),
    actorRole: h.actor_role as Role,
    actorName: String(h.actor_name),
    action: h.action as ApprovalHistoryEntry['action'],
    remark: decryptText(String(h.remark)),
    createdAt: String(h.created_at),
  }));

  return mapEventRow(row, history);
}

export async function createEvent(
  convener: User,
  proforma: ProformaData
): Promise<EventRecord> {
  const pool = await ensureSchema();
  const now = new Date().toISOString();
  const [countRows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) as count FROM events'
  );
  const nextNum = String(Number(countRows[0]?.count ?? 0) + 1).padStart(3, '0');
  const year = new Date().getFullYear();
  const referenceCode = `GU-EVT-${year}-${nextNum}`;

  const stages = createInitialStages();
  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO events (
      reference_code, convener_id, convener_name, status, cycle,
      rejected_by_role, rejected_remark, hos_approved,
      proforma_json, stages_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      referenceCode,
      convener.id,
      convener.name,
      'PENDING_HOS',
      1,
      null,
      null,
      0,
      encryptJson(proforma),
      encryptJson(stages),
      now,
      now,
    ]
  );

  const eventId = Number(res.insertId);
  await pool.query(
    `INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      eventId,
      1,
      'CONVENER',
      convener.name,
      'SUBMITTED',
      encryptText('Submitted Event Approval Proforma for HOS review.'),
      now,
    ]
  );

  const created = await getEventById(eventId);
  if (!created) throw new Error('Failed to load created event.');
  return created;
}

export async function updateAndReapplyEvent(
  eventId: number,
  convener: User,
  proforma: ProformaData,
  resubmitRemark?: string
): Promise<EventRecord> {
  const pool = await ensureSchema();
  const existing = await getEventById(eventId);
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

  await pool.query(
    `UPDATE events
     SET status = 'PENDING_HOS',
         cycle = ?,
         rejected_by_role = NULL,
         rejected_remark = NULL,
         hos_approved = 0,
         proforma_json = ?,
         stages_json = ?,
         updated_at = ?
     WHERE id = ?`,
    [nextCycle, encryptJson(proforma), encryptJson(stages), now, eventId]
  );

  await pool.query(
    `INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [eventId, nextCycle, 'CONVENER', convener.name, action, encryptText(remark), now]
  );

  const updated = await getEventById(eventId);
  if (!updated) throw new Error('Failed to load updated event.');
  return updated;
}

export async function recordApprovalDecision(
  eventId: number,
  reviewer: User,
  decision: 'APPROVE' | 'REJECT',
  remark: string,
  nextStatus: EventStatus
): Promise<EventRecord> {
  const pool = await ensureSchema();
  const existing = await getEventById(eventId);
  if (!existing) {
    throw new Error('Event not found');
  }

  if (reviewer.role === 'CONVENER' || reviewer.role === 'ADMIN') {
    throw new Error('Only approval authorities can approve or reject events');
  }

  const now = new Date().toISOString();
  const stages = { ...existing.stages };
  const roleKey = reviewer.role as ApprovalRole;

  stages[roleKey] = {
    role: roleKey,
    status: decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    reviewerName: reviewer.name,
    remark: remark.trim(),
    actionAt: now,
  };

  if (decision === 'APPROVE') {
    if (PARALLEL_APPROVAL_ROLES.includes(roleKey)) {
      stages.PVC = { ...stages.PVC, status: 'PENDING' };
      stages.VC = { ...stages.VC, status: 'PENDING' };
    } else if (roleKey === 'PVC') {
      stages.VC = { ...stages.VC, status: 'PENDING' };
    }
  }

  const hosApproved =
    decision === 'REJECT' ? 0 : reviewer.role === 'HOS' || existing.hosApproved ? 1 : 0;

  await pool.query(
    `UPDATE events
     SET status = ?,
         rejected_by_role = ?,
         rejected_remark = ?,
         hos_approved = ?,
         stages_json = ?,
         updated_at = ?
     WHERE id = ?`,
    [
      decision === 'REJECT' ? 'REJECTED' : nextStatus,
      decision === 'REJECT' ? reviewer.role : null,
      decision === 'REJECT' ? encryptText(remark.trim()) : null,
      hosApproved,
      encryptJson(stages),
      now,
      eventId,
    ]
  );

  await pool.query(
    `INSERT INTO approval_history (event_id, cycle, actor_role, actor_name, action, remark, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      eventId,
      existing.cycle,
      reviewer.role,
      reviewer.name,
      decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
      encryptText(remark.trim()),
      now,
    ]
  );

  const updated = await getEventById(eventId);
  if (!updated) throw new Error('Failed to load updated event.');
  return updated;
}
