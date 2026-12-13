# Google Play listing: draft for approval

Written 13 Dec 2026. Paste into Play Console → Grow users → Store presence → Main store listing.
Counts were taken from the app's data on that date (commit e0b81b5 plus the About screen); re-check
them if content changes. Play limits: name 30, short description 80, full description 4,000.

Subscriptions are left out on purpose: the paywall is off on Android (`featureTiers.ts`).

## App name

```
UroApp: Urology Reference
```

## Short description

```
Urology calculators, guideline summaries and on-call steps, with sources
```

## Full description

```
UroApp is a reference and training tool for urologists, urology residents and medical students. Scores, thresholds and summaries cite their source with a link, and the reference content works offline.

CALCULATORS
24 calculators and scores, including the PSA toolkit, UCSF-CAPRA and CAPRA-S, EORTC NMIBC risk, IMDC, R.E.N.A.L. and PADUA, IGCCCG, TNM quick staging, IPSS, OABSS, IIEF-5, Guy's and STONE scores, ureteral stone passage, semen analysis (WHO 2021), eGFR, Clavien-Dindo and Charlson.

GUIDELINES
27 conditions, oncological and benign, summarised in our own words from AUA and EAU guidelines. Each one links to the official guideline page.

ON CALL
Step-by-step pathways for testicular torsion (with the TWIST score), ischaemic priapism, Fournier's gangrene, the obstructed infected kidney, genitourinary trauma, and bladder or ureteric injury during surgery.

OPERATIONS
22 operations with anatomy, steps, danger zones and bail-outs, complications, and care before and after surgery. Rehearse the steps in order, or work through 13 intra-operative decision scenarios.

INSTRUMENTS
Scopes, lasers, stents, catheters and more, with schematic 3D models you can turn, zoom and tap to name the parts.

PEDIATRIC UROLOGY
13 tools, including UTD classification, reflux and hydronephrosis grading, the acute scrotum, undescended testis, nocturnal enuresis, neonatal vital signs, maintenance fluids and antibiotic dosing.

ALSO IN THE APP
• PI-RADS, Bosniak and VI-RADS, with the management each category implies
• Drug interactions that matter in urology, sorted by severity
• Surgical consent in English and Arabic for 18 operations, ready to print
• Surveillance schedules for 8 conditions
• A digest of 20 landmark trials
• Weekly reads from PubMed, and upcoming urology congresses

YOUR OWN RECORDS
With an account you can keep a ward list, operative logbook, stent register, pre-op checklists, MDT case sheets and a CME record. You can lock them with a PIN. Calculators, guidelines, on-call pathways and the rest of the reference content need no account.

PRIVACY
Do not enter patient names, record numbers or other identifiers in your records. Calculator inputs stay on your phone. There are no ads and no tracking. The ward list leaves your phone only if you turn on its sync, and it is encrypted on the phone first. You can delete your account inside the app.

IMPORTANT
UroApp is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It is educational and reference material for healthcare professionals and medical students, and is not for patient use. It does not replace clinical judgement, local protocols or the full guidelines. Patients should consult a healthcare professional for medical advice, diagnosis or treatment.

UroApp is independent and is not affiliated with or endorsed by the AUA or the EAU.
```

The first two sentences of IMPORTANT are required: Play's Health Content and Services policy asks for
the "not a medical device" wording in the description, and for a reminder to consult a professional.

## Store settings

- Category: **Medical**
- Contact email: support.uroapp@gmail.com
- Privacy policy: https://ghalebmekh.github.io/UroApp/privacy.html

## Graphics

Made by `tools/screenshots/shoot-play.mjs` into `store/screenshots/play/` (git-ignored).

| Slot | File | Alt text (140 max) |
|---|---|---|
| App icon | `icon-512.png` | White letter U on a violet to blue tile |
| Feature graphic | `feature-graphic.png` | Urology, with its sources. The prostate cancer risk calculator and the on-call screen |
| Phone 1 | `phone/01-home.png` | Home screen with shortcuts to calculators, guidelines, procedures, consent, imaging and drugs |
| Phone 2 | `phone/02-calculator.png` | UCSF-CAPRA calculator showing a score of 3, intermediate risk, with its source |
| Phone 3 | `phone/03-oncall.png` | On-call screen listing six urological emergencies, with testicular torsion open |
| Phone 4 | `phone/04-procedure.png` | Danger zones in percutaneous nephrolithotomy and what to do if each injury happens |
| Phone 5 | `phone/05-instruments.png` | Labelled 3D model of a rigid cystoscope |
| Phone 6 | `phone/06-guidelines.png` | List of oncology guideline summaries from the AUA and EAU |
| Phone 7 | `phone/07-pediatrics.png` | Pediatric urology tools for hydronephrosis, reflux, bladder and bowel |
| Phone 8 | `phone/08-consent.png` | TURP consent form in English and Arabic side by side |

## Before publishing

- **Account type.** Google requires an organization account, with a D-U-N-S number, for health apps
  "such as medical apps": https://support.google.com/googleplay/android-developer/answer/13634885
- **Health apps declaration** and **Data safety** forms, both under App content.
- The privacy policy still describes only Apple billing, Face ID and CME certificate photos. Review it
  for Android and ward photos first.
