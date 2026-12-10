# STATE.md — إخطارات التأمين النهائي (insur-notices)

Snapshot as of **2026-12-07 10:47 EET**. Read this before changing anything.
Owner: Mahmoud Salah (محمود صلاح) — Egyptian Airports Company. App credit line
«إعداد: محمود صلاح» must stay on every screen and must not be editable.

## Live versions

| Thing | Value |
|---|---|
| App (PWA) | https://insur-notices.web.app/ — **version 2.57** |
| Hosting | Firebase Hosting site `insur-notices` (Google infra; `netlify.app` and `pages.dev` are blocked in Egypt) |
| Apps Script project | `1jaw2E-ELZAlUcj5pwZRBh_FajRXcnErF_TOKnZ0UAeb2NqvJJf9XLYi6` |
| Apps Script deployed version | **19** (deployed 2026-12-10 06:25 EET) |
| Apps Script web app URL | https://script.google.com/macros/s/AKfycby3vd_xL6H_c9bdm4vauD-DBsvAS6k1AjB0QtIwvhSXBK3ANucJbKHHomOm3JEl03p7Hw/exec |
| Deployment ID | `AKfycby3vd_xL6H_c9bdm4vauD-DBsvAS6k1AjB0QtIwvhSXBK3ANucJbKHHomOm3JEl03p7Hw` |
| Google account | mahmoudzahana15@gmail.com (Sheets / Drive / Gmail / Apps Script) |
| Data sheet | `1nfkRbv-f5mdrQ5GoeyMfvp2NQepXnIwwFraQJYdZbjk` — «إخطارات التأمين النهائي — الشركة المصرية للمطارات» |

This repository is a **mirror of the live code**, not the deploy source. It is kept in
sync by hand: `index.html` + `sw.js` + assets are exactly what the live site serves,
and `deploy/Code.gs.txt` is exactly what the Apps Script editor holds.

GitHub's web editor normalises the trailing newline when a file is saved here, so a file
may end with one newline more or fewer than the live copy; the content is otherwise
identical. Compare with `diff`, not `cmp`.

## How the pieces fit

- **index.html** — the entire front-end app (single file: HTML + CSS + JS, Arabic/English,
  RTL, dark mode). It talks to the Apps Script web app over JSONP
  (`?api=1&fn=<action>&...&callback=cb`).
- **sw.js** — service worker; its cache name is `nt-<version>` and must be bumped with
  every deploy, otherwise phones keep the old app.
- **deploy/Code.gs.txt** — the Apps Script server (`Code.gs`): reads/writes the sheet,
  owns the password/session, the 30% and deadline math, FCM push and the daily trigger.
- Assets: `logo-*`, `icon-*`, `badge-*`, `f-*.woff2` (self-hosted fonts), `manifest.json`.

## Sheet: tabs

`لوحة متابعة` (dashboard, formulas) · `الإشعارات` (hidden, FCM subscriptions) ·
`الإخطارات` (the data) · `المدفوعات` (payments) · `الإعدادات` (settings: fiscal year,
numbering start, alert days, 30% rate) · `دليل الاستخدام` · `حول النظام`

## Sheet `الإخطارات`: column map (A..AH)

| Col | Field | Notes |
|---|---|---|
| A | رقم الإخطار | numbering restarts each fiscal year from 701 |
| B | اسم الشركة المترست عليها | |
| C | اسم العملية / المزايدة | |
| D | المسؤول عن المتابعة | free text with suggestions |
| E | تاريخ توقيع الإخطار | yyyy-mm-dd |
| F | آخر ميعاد سداد | formula: E + 15 days |
| G | الأيام الباقية | formula |
| H | آخر ميعاد جواب الاستعجال | formula: F + 2 days |
| I | القيمة الإجمالية السنوية | |
| J | نسبة التأمين | default 0.30 |
| K | إجمالي المطلوب من التأمين (بعملة الإخطار) | formula: I × J |
| L | الدمغات (جنيه مصري دايمًا) | separate from insurance, always EGP |
| M | العملة (التأمين) | جنيه / دولار |
| N | المسدد من التأمين | from `المدفوعات` |
| O | المتبقي من التأمين | formula |
| P | المسدد من الدمغات (جنيه) | from `المدفوعات` |
| Q | المتبقي من الدمغات (جنيه) | formula |
| R | المرحلة الحالية | formula, see stages |
| S | المطلوب دلوقتي | formula |
| T | تاريخ جواب الاستعجال (فعلي) | |
| U | تاريخ المذكرة (فعلي) | |
| V | حالة العملية | e.g. «مذكرة للواء», «تحويل شئون قانونية», «مرفوعة للشئون القانونية», «تم مد العقد» |
| W | ملاحظات | |
| X | مسح الإخطار (علّم هنا) | TRUE greys the notice out of all totals; the number stays reserved |
| Y | السنة المالية (تلقائي) | fiscal year starts July 1 |
| Z | مفتاح داخلي | internal key (number|fiscal year) |
| AA | ميعاد المرحلة الحالية | stage countdown base |
| AB | حالة الميعاد | |
| AC | تاريخ جواب الشؤون (فعلي) | |
| AD | تنبيه | manual alert flag |
| AE | العنوان | added 2026-12-06 (site address) |
| AF | الجهة الطالبة | added 2026-12-06 (requesting department) |
| AG | تم سداد التأمين | TRUE = Mahmoud ticked "insurance fully paid": phase becomes «تم سداد التأمين», countdown and alerts stop |
| AH | تاريخ سداد الشركة (فعلي) | actual company payment date; editable in the app via `setPayDate` |
| AI | رقم تواصل الشركة | company contact number, stored as text; editable in the app detail screen via `setPhone` |

## Stages (phase values in R)

`لسه فاضل` (open) → `قرّب` (due soon) → `فات الميعاد` (past due: send urgency letter) →
`فات الاستعجال` (past the 48h window: memo to the chairman) → `تحويل شئون قانونية` →
`مرفوعة للشئون القانونية` (no day counter) · plus `مدفوع جزء` (partly paid),
`خلص` (paid), `اتلغت` (cancelled), `سارية` (active).

## Business rules

1. Final insurance = **30%** of the annual total value. Stamps (الدمغات) are separate and
   always in EGP, even when the insurance is in USD. No tax field (removed on request).
2. Deadline = signing date **+ 15 days**. Payments may be partial, by bank transfer/deposit
   or at the company treasury.
3. Unpaid after 15 days → urgency letter (جواب استعجال) with a **48-hour** window.
4. Then a memo (مذكرة) to the chairman (اللواء رئيس مجلس الإدارة), no fixed duration.
5. After approval, a letter to legal affairs (الشئون القانونية) starts proceedings.
6. Fiscal year starts **July 1**; notice numbering restarts at **701** each year.
7. Payment currency is derived from the payment type: insurance → notice currency,
   stamps → EGP. Never mix them.

## App features (2.57)

Tapping a notice in الإخطارات opens a full detail screen (all money fields, dates, address,
requesting entity, status, notes, and the company contact field with its own save button).
Tabs: الرئيسية (dashboard) · الإخطارات (list + search) · إخطار جديد (new notice) ·
دفعة (payment) · التنبيهات (alerts) · الإعدادات · حول النظام.
- Card shows: value, required 30%, remaining, stamps, notice issue date, company payment
  date (editable, saved via `setPayDate`), and the deadline (issue + 15 days).
- Search normalises Arabic-Indic digits (٠-٩ and ۰-۹), decimal comma and thousands separators.
- Alerts tab hides what has been read; tapping one closes only that notification.
- Android back button walks back through screens (history/popstate); exit only from home.
- Performance: tabs are built once and hidden/shown, pre-render after data arrives,
  self-hosted fonts, server-side cache (CacheService, 3 min).
- Prefs (language, theme) are stored server-side via `setPrefs`.

## Notifications

FCM project `insur-notices`; device tokens in the hidden tab `الإشعارات`;
daily trigger runs `pushDue` at **09:00** Cairo, warns at **LEAD_DAYS = 2** and on the day;
`SENT_LOG` in script properties prevents duplicates.

## Server API actions (`?api=1&fn=`)

`status, login, createPassword, getAll, addNotice, addPayment, setLegal, setPaid,
setPayDate, setPhone, setPrefs, changePassword, saveSub, delSub, testPush`
Sessions: token in script properties, 10-minute idle timeout; 5 failed password attempts
lock login for 5 minutes.

## Deploying

**Front-end (index.html / sw.js / assets)** — Firebase Hosting REST API:
1. Bump the version string in `index.html` **and** the `nt-<version>` cache name in `sw.js`.
2. Mint a Google OAuth access token (OAuth Playground, account mahmoudzahana15@gmail.com).
3. Create a version → `populateFiles` → upload the required gzip blobs → `finalize` →
   create a release for site `insur-notices`.

**Server (Code.gs)** — open the Apps Script editor, replace `Code.gs` with the new file,
save, then Deploy → Manage deployments → edit → **New version** → Deploy.
After any server change, copy the new file to `deploy/Code.gs.txt` here so the mirror stays true.

## Rules for anyone editing this

- **Never invent or "fix" a recorded date, amount or number.** If a cell or a request is
  ambiguous, ask Mahmoud through the main agent.
- Test on a **390px mobile viewport** and send a real screenshot; he judges on the phone.
- Nothing paid: no paid plans, stores or subscriptions (he refused the Play Store).
- The credit line «إعداد: محمود صلاح» stays, decorated and locked.
- The data sheet is the only place real notices live; use the demo sheet
  `1onxu1Lq1O6OfWNl8LrE80_vJ4UT6FiFVgtQx5C8RfsU` for experiments.

## Data state at this snapshot

`الإخطارات` holds 18 data rows: notices **701–717** plus **الملحق رقم ٢** (row number `2`,
sitting between 701 and 702, status «تم مد العقد», no value). Every listed notice has
AG = TRUE (insurance settled) except the appendix.
