# Changelog

## 1.1.1

No changes to how the library behaves; upgrading is safe.

- A live demo you can try in the browser: https://ckgiri.github.io/mailsure/, linked from the README.

## 1.1.0

New features. Nothing changes for existing code; upgrading is safe.

- `mailsure/disposable`: about 10,500 disposable domains, from the community-maintained [disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains) list (CC0 1.0) merged with mailsure's own list. Pass it to the main API with `check(email, { disposableDomains })`, or call its `isDisposable`. It's a separate entry so the main bundle stays about 7 KB gzipped; the full list adds about 60 KB, which servers don't mind and signup pages usually don't need. The set is built on first use and lookups take constant time, subdomains included.
- `disposableDomains` now also accepts a set (any object with `has`), such as the full list or your own `Set`. A set flags addresses but doesn't stop typo suggestions: the community list includes look-alikes such as `gmial.com`, and people who type them almost always meant the real provider.
- `mailsure/react`: `useEmailCheck(value, options)` checks an input as the user types (debounced, 300 ms by default) and returns `{ result, suggestion, accept }`. React is an optional peer dependency; the other entries never load it.
- `mailsure/dom`: `attachEmailHint(input, options)` shows "Did you mean …?" under a plain HTML input and fills in the fix on click. Returns a cleanup function. Safe to import on a server.
- `createEmailChecker`, the debounced `check` behind both, exported from `mailsure/react` and `mailsure/dom` for other frameworks.
- The disposable list updates itself: a weekly GitHub Actions workflow downloads the community list, runs the tests and opens a pull request for review.

## 1.0.1

No changes to how the library behaves; upgrading is safe.

- README: a picture of the library in action, and links to the new contributing guide, Discussions and Code of Conduct.
- The project is open to contributors: contributing guide, code of conduct, security policy, and issue and pull request templates.
- Added a GitHub Actions workflow that publishes new versions to npm with provenance.

## 1.0.0

First stable release. mailsure checks email addresses at signup, with no dependencies.

- `check(email, options)`: syntax (a practical subset of RFC 5321/5322, with quoted local parts, Unicode and optional IP domains), a typo suggestion, and disposable, role and free flags. Returns a reason when an address is invalid. Never throws.
- `suggest(email)`: "Did you mean …?" fixes for about 45 popular mailbox providers worldwide and in India (`gmial.com` → `gmail.com`, `yahoo.co.on` → `yahoo.co.in`) and for TLDs that don't exist (`.con`, `.cmo`, `.ogr`). Unknown domains are left alone.
- `isEmail`, `isDisposable` (about 230 well-known disposable services, subdomains included), `isRole`, `isFree`.
- `normalize(email, { canonical: true })`: provider-aware forms for finding duplicate sign-ups (Gmail dots and `+tags`, `googlemail.com`, Outlook, iCloud, Proton, Fastmail and Yahoo tags).
- Options: `allowDisposable`, `allowRole`, `allowIp`, `allowUnicode`, extra `domains` and `disposableDomains`.
- `mailsure/dns` (Node.js): `hasMx` with A/AAAA fallback and null MX support, and `checkDeliverable`. Returns `null` instead of guessing when DNS fails or times out.
- ESM and CommonJS builds with TypeScript types. Works in browsers and edge runtimes (except `mailsure/dns`).

## 0.0.1

- Name reservation on npm. No code.
