/**
 * UroApp's own native plugin: ios/App/App/UroNativePlugin.swift and
 * android/app/src/main/java/com/uroapp/clinical/UroNativePlugin.java. Only
 * callable inside the native shell — check Capacitor.isNativePlatform() first.
 */
import { registerPlugin } from '@capacitor/core';

export interface NativeEvent {
  title: string;
  /** yyyy-mm-dd, all-day. */
  startDate: string;
  /** yyyy-mm-dd, inclusive. */
  endDate: string;
  location?: string;
  url?: string;
  notes?: string;
}

interface UroNativePlugin {
  /** iOS only. Renders HTML to an A4 PDF in the temp folder; resolves its file:// URI. */
  htmlToPdf(o: { html: string; fileName: string }): Promise<{ uri: string }>;
  /** Android only. Opens the system print dialog (which offers Save as PDF). */
  printHtml(o: { html: string; jobName: string }): Promise<void>;
  /** One event: the system "New Event" sheet. Several: saved to the default calendar. */
  addEvents(o: { events: NativeEvent[] }): Promise<{ added: number }>;
  /** iOS only. Asks iOS to show its rating prompt; iOS decides whether it appears. */
  requestReview(): Promise<void>;
}

export const UroNative = registerPlugin<UroNativePlugin>('UroNative');
