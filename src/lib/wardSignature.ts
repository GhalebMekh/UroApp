/** "Sent with UroApp" under shared ward updates (owner, 2026-12-13). On by default; off in More. */
import { getJSON, setJSON } from './storage';

const KEY = 'uroapp.wardsignature.v1';
export const SIGNATURE = '_Sent with UroApp_';

export const loadSignature = async (): Promise<boolean> => (await getJSON<unknown>(KEY, true)) !== false;
export const saveSignature = (on: boolean): Promise<void> => setJSON(KEY, on);

export const sign = (text: string, on: boolean): string => (on ? `${text}\n\n${SIGNATURE}` : text);
