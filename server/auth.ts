import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

interface SessionPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getEnvPasscode(): string {
  const val = process.env.ADMIN_PASSCODE;
  return typeof val === 'string' ? val.trim() : '';
}

function readStoredCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) {
      return null;
    }
    const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredCredential(cred: StoredAdminCredential): void {
  ensureDataDir();
  const tmpFile = `${AUTH_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cred, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpFile, AUTH_FILE);
}

function safeEqualText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf-8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf-8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function getAuthStatus(): { configured: boolean; mode: 'env' | 'local' | 'setup_required' } {
  if (getEnvPasscode().length > 0) {
    return { configured: true, mode: 'env' };
  }
  if (readStoredCredential() !== null) {
    return { configured: true, mode: 'local' };
  }
  return { configured: false, mode: 'setup_required' };
}

export function setupInitialAdmin(password: string): { ok: true; token: string } | { ok: false; error: string; status: number } {
  const status = getAuthStatus();
  if (status.configured) {
    return { ok: false, error: 'Пароль администратора уже настроен.', status: 409 };
  }
  if (typeof password !== 'string' || password.trim().length < 6 || password.length > 128) {
    return { ok: false, error: 'Пароль должен содержать от 6 до 128 символов.', status: 400 };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  writeStoredCredential({
    salt,
    hash,
    createdAt: new Date().toISOString(),
  });

  return { ok: true, token: createSessionToken() };
}

export function loginAdmin(password: string): { ok: true; token: string } | { ok: false; error: string; status: number } {
  if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
    return { ok: false, error: 'Введите пароль.', status: 400 };
  }

  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    if (safeEqualText(password, envPass)) {
      return { ok: true, token: createSessionToken() };
    }
    return { ok: false, error: 'Неверный пароль администратора.', status: 401 };
  }

  const stored = readStoredCredential();
  if (!stored) {
    return { ok: false, error: 'Пароль администратора ещё не задан.', status: 400 };
  }

  const computed = hashPassword(password, stored.salt);
  const bufComputed = Buffer.from(computed, 'hex');
  const bufStored = Buffer.from(stored.hash, 'hex');
  if (bufComputed.length === bufStored.length && crypto.timingSafeEqual(bufComputed, bufStored)) {
    return { ok: true, token: createSessionToken() };
  }

  return { ok: false, error: 'Неверный пароль администратора.', status: 401 };
}

function createSessionToken(): string {
  const now = Date.now();
  const payload: SessionPayload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadEncoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadEncoded)
    .digest('base64url');
  return `${payloadEncoded}.${signature}`;
}

export function verifySessionToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) {
    return false;
  }
  const payloadEncoded = token.slice(0, dotIdx);
  const signatureProvided = token.slice(dotIdx + 1);
  if (!payloadEncoded || !signatureProvided) {
    return false;
  }

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadEncoded)
    .digest('base64url');

  const sigBufA = Buffer.from(signatureProvided, 'utf-8');
  const sigBufB = Buffer.from(expectedSig, 'utf-8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadEncoded, 'base64url').toString('utf-8')) as Partial<SessionPayload>;
    return (
      parsed.role === 'admin' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}
