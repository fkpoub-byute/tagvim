import type { AppBackupPayload } from '../../types/calendar';

export const BACKUP_SCHEMA_VERSION = 1;

export function createBackupPayload(
  data: Omit<AppBackupPayload, 'schemaVersion' | 'app' | 'exportedAt'>
): AppBackupPayload {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: 'ROOZ',
    exportedAt: new Date().toISOString(),
    ...data,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: AppBackupPayload;
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppBackupPayload>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'فایل پشتیبان ساختار معتبری ندارد.' };
    }
    if (parsed.app !== 'ROOZ') {
      return { valid: false, error: 'این فایل متعلق به برنامه روز (ROOZ) نیست.' };
    }
    if (!Array.isArray(parsed.events)) {
      return { valid: false, error: 'لیست رویدادها در فایل پشتیبان نامعتبر است.' };
    }
    for (const ev of parsed.events) {
      if (!ev || typeof ev.id !== 'string' || typeof ev.title !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ev.startDate)) {
        return { valid: false, error: 'یک یا چند رویداد در فایل پشتیبان ساختار تاریخ یا شناسه نادرست دارند.' };
      }
    }
    if (parsed.countdowns && !Array.isArray(parsed.countdowns)) {
      return { valid: false, error: 'بخش شمارش معکوس نامعتبر است.' };
    }
    return { valid: true, payload: parsed as AppBackupPayload };
  } catch {
    return { valid: false, error: 'خطا در خواندن JSON. لطفاً یک فایل پشتیبان سالم انتخاب کنید.' };
  }
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
