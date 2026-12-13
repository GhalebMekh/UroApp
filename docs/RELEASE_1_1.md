# UroApp 1.1 for iOS: release pack (draft for approval)

Written 13 Dec 2026. The App Store still has 1.0 (24 Nov 2026). Nothing here has been entered in App
Store Connect.

## Before submitting

1. **Privacy page.** The live page is the 30 October version, which says the ward list is never uploaded.
   1.1 can sync it (opt-in, encrypted). Publish `docs/legal/privacy.html` to gh-pages first.
2. **Review account.** Ward list, logbook and other records now need an account, so App Review needs a
   working demo email and password (App Review Information → Sign-in required). The owner creates it
   and types it in. Put no real cases in it.
3. **Description.** The live text says "the ward list and MDT sheets are never uploaded" and "An account
   is optional". Both are out of date; use the new text below.
4. **Test on an iPhone:** the About links, the ward message signature and More → Rate UroApp. The rating
   prompt cannot be tested in TestFlight: iOS never shows it there.

## What's New in 1.1 (English)

```
WARD
• Patients grouped by consultant, with drains, outputs and labs
• Ward updates ready to share, for one patient or a consultant's whole list
• A referrals list
• Pick common medical conditions from a list instead of typing
• Optional ward list sync between your devices, encrypted with your own passphrase

THEATRE
• Pre-op checklists
• A stent register with removal reminders
• Instruments in 3D. Turn them, zoom in and tap a part to name it. Free for everyone

LEARNING
• A digest of 20 landmark urology trials
• Neonatal vital signs reference
• Workshops and regional meetings in Conferences

DESIGN
• Light theme, and a choice of accent colour
• Faster tabs, a swipe from the edge to go back, and a simpler Home
• Lab values in either unit in the calculators

Please note: the ward list, logbook and your other records now need a free account. Records already on your phone stay there and appear again once you sign in. Calculators, guidelines, on-call pathways and the other reference tools need no account.

Found a problem or a clinical error? Write to support.uroapp@gmail.com
```

## Promotional text (170)

```
Now with instruments in 3D, free for everyone. Plus pre-op checklists, a stent register with removal reminders, and ward updates ready to share.
```

## Description (English, 4,000)

```
UroApp is a clinical reference and training tool for urologists and urology residents. Scores, thresholds and summaries cite their source with a link, and the reference content works offline, on the ward, in theatre or in the basement.

CALCULATORS
24 calculators and scores: PSA toolkit, UCSF-CAPRA and CAPRA-S, ISUP Grade Group, EORTC NMIBC risk, IMDC, R.E.N.A.L. and PADUA, adrenal incidentaloma, IGCCCG, TNM quick staging, IPSS, OABSS, IIEF-5, Guy's and STONE scores, ureteral stone passage, semen analysis (WHO 2021), free testosterone, eGFR, Clavien-Dindo, Charlson and more.

GUIDELINES
27 conditions, oncological and benign, summarised in our own words from the AUA and EAU guidelines, each linking to the official guideline page.

ON CALL
Testicular torsion (with the TWIST score), ischaemic priapism, Fournier's gangrene, the obstructed infected kidney, genitourinary trauma, and bladder or ureteric injury during surgery.

INSTRUMENTS IN 3D
Scopes, stents, catheters and more as schematic models you can turn, zoom and tap to name the parts.

OPERATIONS
22 operations with anatomy, steps, danger zones and bail-outs, complications, and care before and after surgery. Rehearse the steps, or work through 13 intra-operative decision scenarios.

PEDIATRIC UROLOGY
13 tools, including UTD classification, reflux and hydronephrosis grading, the acute scrotum, undescended testis, enuresis, neonatal vital signs, maintenance fluids and antibiotic dosing.

YOUR RECORDS
Ward list with reminders and shareable updates, referrals, operative logbook, stent register, pre-op checklists, MDT case sheets and a CME tracker. These need a free account.

ALSO
• PI-RADS, Bosniak and VI-RADS with the management each category implies
• Drug interactions that matter in urology
• English and Arabic surgical consent for 18 operations, ready to print
• Surveillance schedules for 8 conditions
• Weekly reads from PubMed, 20 landmark trials, and upcoming congresses

PRIVACY
Do not enter patient names, record numbers or other identifiers. Calculator inputs never leave your phone. The ward list is uploaded only if you turn on its sync, and it is encrypted on your phone first. MDT sheets, stents, pre-op checklists and ward photos are never uploaded. Lock your records with a PIN or Face ID.

SUBSCRIPTIONS
Calculators, guidelines, on-call, imaging, drug interactions, pediatrics and instruments are free. UroApp Pro (monthly or yearly) adds the inpatient tracker, operative logbook, stent register, pre-op checklists, bilingual consent, surveillance schedules, operative rehearsal, intra-op scenarios, weekly reads and the trials digest. UroApp Elite (monthly or yearly) adds MDT case sheets, the CME / CPD tracker and your surgical audit. Payment is charged to your Apple ID at confirmation; subscriptions renew automatically unless cancelled at least 24 hours before the end of the period, and can be managed in your App Store account settings.
Terms of Use: https://ghalebmekh.github.io/UroApp/terms.html
Privacy Policy: https://ghalebmekh.github.io/UroApp/privacy.html

UroApp supports clinical decision-making by healthcare professionals. It does not replace clinical judgement, local protocols or the full guideline and prescribing information.
```

## App Review notes

```
UroApp is a reference and training tool for urologists and urology residents. It does not diagnose or treat patients. A medical disclaimer is shown at first launch and under More.

Reference tools (calculators, guidelines, on-call, imaging, drugs, pediatrics, instruments) need no account. The user's own records (ward list, referrals, logbook, stents, pre-op, MDT, CME) need a free account; please use the demo account in the sign-in fields. Account deletion: More > Account > Delete account.

New in 1.1: ward list sync is off by default. When the user turns it on, the list is encrypted on the device with a passphrase we never receive. Users are told not to enter patient identifiers.

Subscriptions: locked features show "See plans". Restore Purchases is in More > Subscription.
```

## Arabic App Store page (new localisation: Arabic)

The app's interface is in English, and the text says so. **The owner should read this as an Arabic-speaking
urologist before it is used.**

Name (30)

```
UroApp: دليل المسالك البولية
```

Subtitle (30)

```
حاسبات وإرشادات ومناوبات
```

Keywords (100)

```
مسالك,بولية,جراحة,طبيب,مقيم,بروستاتا,حصوات,كلى,مثانة,حاسبة,طبية,مناوبة,موافقة,إرشادات,urology
```

Promotional text (170)

```
أدوات المناظير والقساطر بنماذج ثلاثية الأبعاد مجانًا للجميع، مع قوائم ما قبل العملية وسجل الدعامات وتذكير بموعد إزالتها.
```

Description (4,000)

```
UroApp مرجع سريري وأداة تدريب لأطباء المسالك البولية والأطباء المقيمين. الدرجات والحدود والملخصات مرفقة بمصادرها مع رابط لكل مصدر، والمحتوى المرجعي يعمل دون إنترنت.

واجهة التطبيق باللغة الإنجليزية، ونماذج الموافقة على العمليات بالعربية والإنجليزية.

الحاسبات
24 حاسبة ودرجة، منها أدوات PSA وUCSF-CAPRA وEORTC وIMDC وR.E.N.A.L. وIPSS ودرجات الحصوات وeGFR.

الإرشادات
ملخصات بصياغتنا لـ 27 حالة من إرشادات الجمعيتين الأمريكية (AUA) والأوروبية (EAU)، مع رابط للصفحة الرسمية لكل منها.

المناوبة
خطوات التعامل مع التواء الخصية، والقساح الإقفاري، وغرغرينا فورنييه، والكلية المسدودة الملتهبة، وإصابات الجهاز البولي التناسلي، وإصابة المثانة أو الحالب أثناء الجراحة.

الأدوات الجراحية
نماذج تخطيطية ثلاثية الأبعاد للمناظير والدعامات والقساطر، يمكنك تدويرها وتكبيرها والضغط على أجزائها لمعرفة أسمائها.

العمليات
22 عملية: التشريح والخطوات ومناطق الخطر وكيفية التصرف عند حدوث مضاعفة، والرعاية قبل العملية وبعدها.

مسالك الأطفال
13 أداة، منها تصنيف UTD ودرجات الارتجاع وألم الصفن الحاد والخصية المعلقة والسوائل وجرعات المضادات الحيوية.

الموافقة على العمليات
نماذج بالعربية والإنجليزية لـ 18 عملية، جاهزة للطباعة.

سجلاتك
قائمة المرضى في الجناح، والاستشارات، وسجل العمليات، وسجل الدعامات، وقوائم ما قبل العملية، وساعات التعليم الطبي المستمر. تحتاج هذه السجلات إلى حساب مجاني.

الخصوصية
لا تُدخل أسماء المرضى أو أرقام ملفاتهم أو أي بيانات تدل عليهم. مدخلات الحاسبات لا تغادر هاتفك. لا تُرفع قائمة الجناح إلا إذا فعّلت المزامنة بنفسك، وتُشفَّر على هاتفك قبل رفعها.

الاشتراكات
الحاسبات والإرشادات والمناوبة والأشعة والتداخلات الدوائية ومسالك الأطفال والأدوات الجراحية مجانية. يضيف UroApp Pro (شهري أو سنوي) متابعة المرضى المنومين وسجل العمليات وسجل الدعامات وقوائم ما قبل العملية ونماذج الموافقة وجداول المتابعة والتدريب على العمليات والقراءات الأسبوعية وملخصات الدراسات. ويضيف UroApp Elite (شهري أو سنوي) أوراق اجتماع الأورام ومتابعة ساعات التعليم الطبي المستمر ومراجعة نتائجك الجراحية. يُحصَّل المبلغ من حساب Apple عند تأكيد الشراء، ويتجدد الاشتراك تلقائيًا ما لم يُلغَ قبل 24 ساعة على الأقل من نهاية الفترة، ويمكن إدارته من إعدادات حسابك في App Store.
شروط الاستخدام: https://ghalebmekh.github.io/UroApp/terms.html
سياسة الخصوصية: https://ghalebmekh.github.io/UroApp/privacy.html

التطبيق أداة مساندة للممارسين الصحيين، ولا يغني عن الحكم السريري أو البروتوكولات المحلية أو النص الكامل للإرشادات.
```
