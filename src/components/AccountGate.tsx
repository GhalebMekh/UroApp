import type { ReactNode } from 'react';
import { SignedOut } from './AccountSettings';
import { useAccount } from '@/lib/accountContext';

/**
 * Personal records (ward list, referrals, logbook, stents, pre-op, MDT, CME)
 * need a free account (owner, 2026-12-12). Reference tools (calculators,
 * guidelines, on-call, drugs, imaging, paediatrics, instruments) are never
 * wrapped in this, which keeps Apple 5.1.1(v): no login for features that
 * aren't account-based. Builds without Supabase show the section as before.
 *
 * Data already on the phone is untouched; it shows again after sign-in.
 */
export function AccountGate({ children }: { children: ReactNode }) {
  const { status } = useAccount();
  if (status === 'disabled' || status === 'signedIn') return <>{children}</>;
  if (status === 'loading') return <p className="mx-auto max-w-wrap px-6 py-12 text-[13px] text-muted-2">Loading…</p>;

  return (
    <div className="mx-auto max-w-wrap px-4 py-8 sm:px-6">
      <section className="mx-auto max-w-md rounded-card border border-line bg-navy-2 p-6">
        <h3 className="font-display text-[18px] font-medium">Create a free account</h3>
        <p className="mb-5 mt-2 text-[14px] text-muted">
          Your ward list, logbook and other records are kept with an account, so they can be backed up and moved to a
          new phone. Calculators, guidelines and on-call tools stay open without one. Anything already on this phone
          stays here and shows again once you sign in.
        </p>
        <SignedOut />
      </section>
    </div>
  );
}
