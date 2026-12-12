-- Encrypted ward list sync (owner decision 2026-12-11).
--
-- The ward list ('uroapp.rounding.v1') and referrals ('uroapp.referrals.v1') may now be stored, but only as an
-- end-to-end encrypted envelope made on the device (src/lib/syncCrypto.ts):
-- { alg, iter, salt, iv, ct }. The passphrase never reaches the server, so
-- the server cannot read it. MDT sheets ('uroapp.mdt.v1'), stents and pre-op
-- checklists stay off the list and are still rejected.
--
-- Run once in the Supabase SQL editor BEFORE shipping a build with ward sync.

alter table public.user_data drop constraint if exists user_data_key_check;
alter table public.user_data add constraint user_data_key_check check (key in (
                'uroapp.oplog.v1',
                'uroapp.cme.v1',
                'uroapp.cme.target.v1',
                'uroapp.tools.v1',
                'uroapp.rehearsal.v1',
                'uroapp.rounding.v1',
                'uroapp.referrals.v1'
              ));

-- The ward list and referrals are accepted only as ciphertext: exactly these five fields.
alter table public.user_data drop constraint if exists user_data_ward_encrypted;
alter table public.user_data add constraint user_data_ward_encrypted check (
  key not in ('uroapp.rounding.v1', 'uroapp.referrals.v1')
  or (
    jsonb_typeof(value) = 'object'
    and value ->> 'alg' = 'aes-gcm-256/pbkdf2-sha256'
    and jsonb_typeof(value -> 'iter') = 'number'
    and jsonb_typeof(value -> 'salt') = 'string'
    and jsonb_typeof(value -> 'iv') = 'string'
    and jsonb_typeof(value -> 'ct') = 'string'
    and value - 'alg' - 'iter' - 'salt' - 'iv' - 'ct' = '{}'::jsonb
  )
);
