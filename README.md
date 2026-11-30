<div align="center">

<h1>mailsure</h1>

<h3>Catch bad email addresses at signup, before they cost you a user.</h3>

<p>
  <a href="https://www.npmjs.com/package/mailsure"><img src="https://img.shields.io/npm/v/mailsure?color=blue" alt="npm version"></a>
  <a href="https://github.com/ckgiri/mailsure/actions/workflows/ci.yml"><img src="https://github.com/ckgiri/mailsure/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/mailsure?activeTab=dependencies"><img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="zero dependencies"></a>
  <a href="https://www.npmjs.com/package/mailsure"><img src="https://img.shields.io/npm/types/mailsure" alt="TypeScript types included"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/mailsure" alt="MIT license"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/contributions-welcome-brightgreen" alt="contributions welcome"></a>
</p>

<p>
  <a href="https://ckgiri.github.io/mailsure/"><b>Try it live</b></a> ·
  <a href="#installation">Installation</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#api">API</a> ·
  <a href="#options">Options</a> ·
  <a href="#full-disposable-list">Disposable list</a> ·
  <a href="#react-hook">React</a> ·
  <a href="#dom-helper">DOM</a> ·
  <a href="#dns-checks">DNS checks</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="#sponsors">Sponsors</a>
</p>

</div>

**mailsure** is a lightweight, zero-dependency library that checks email addresses at signup. It validates the syntax, suggests fixes for typos like `gmial.com`, and flags disposable, role and free addresses. It runs in Node.js, browsers and edge runtimes.

**[Try it live →](https://ckgiri.github.io/mailsure/)** type an email address and see typo suggestions and disposable checks as you type.

```js
check("ana@gmial.com").suggestion
// → "ana@gmail.com"
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/mailsure/main/docs/mailsure-preview-dark.png">
    <img src="https://raw.githubusercontent.com/ckgiri/mailsure/main/docs/mailsure-preview.png" alt="A signup form where the email rahul.sharma@gmial.com shows the hint: Did you mean rahul.sharma@gmail.com? Next to it, check() results: yahoo.co.ni and outlok.com get suggestions, mailinator.com is disposable, admin@ is a role address, amit..k@gmail.com is invalid, and a rediffmail.com address looks good." width="100%">
  </picture>
</p>

## ✨ Features

- ✅ **Practical syntax checks**: the parts of RFC 5321/5322 that real mail servers accept, with a clear reason when an address fails
- 🔤 **Typo suggestions**: `gmial.com` → `gmail.com`, `gmail.con` → `gmail.com`, `yahoo.co.on` → `yahoo.co.in`
- 🗑️ **Disposable addresses**: about 230 well-known throwaway services built in, and about 10,500 in `mailsure/disposable` from a community list updated weekly, subdomains included
- 👥 **Role addresses**: `admin@`, `support@`, `noreply@` and other shared inboxes
- 🆓 **Free providers**: tells Gmail, Outlook, Yahoo and Rediffmail users apart from work addresses
- 🔁 **Duplicate detection**: canonical forms for Gmail dots, `+tags` and `googlemail.com`
- 🌍 **Unicode**: international addresses such as `user@例え.jp`
- ⚛️ **React hook**: `useEmailCheck` checks as the user types, debounced, with a one-call `accept()` for the fix
- 🖱️ **Plain HTML forms**: `attachEmailHint` adds a clickable "Did you mean …?" under any input
- 📡 **Optional MX check**: ask DNS whether the domain can receive mail (Node.js)
- ⚡ **Fast and safe**: linear time, never throws, tested against inputs built to slow it down
- 📦 **Zero dependencies**: about 7 KB gzipped, with TypeScript types. React is optional and only loaded by `mailsure/react`

## Installation

```bash
npm install mailsure
```

## Quick start

```js
import { check } from "mailsure";

check("Ana@Gmial.com");
// {
//   valid: true,
//   email: "Ana@gmial.com",
//   local: "Ana",
//   domain: "gmial.com",
//   disposable: false,
//   role: false,
//   free: false,
//   suggestion: "Ana@gmail.com"
// }

check("a..b@example.com");
// { valid: false, reason: "syntax", ... }

check("temp@mailinator.com", { allowDisposable: false });
// { valid: false, reason: "disposable", disposable: true, ... }
```

A typo suggestion does not make an address invalid. `gmial.com` could be a real domain, so ask the user instead of changing it for them.

**"Did you mean …?" in a signup form (React)**

```jsx
import { useState } from "react";
import { useEmailCheck } from "mailsure/react";

function EmailField() {
  const [email, setEmail] = useState("");
  const { suggestion, accept } = useEmailCheck(email);

  return (
    <label>
      Email
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      {suggestion && (
        <button type="button" onClick={() => setEmail(accept())}>
          Did you mean {suggestion}?
        </button>
      )}
    </label>
  );
}
```

**Plain HTML forms**

```js
import { attachEmailHint } from "mailsure/dom";

const stop = attachEmailHint(document.querySelector("#email"));
// Shows "Did you mean ana@gmail.com?" under the input; a click fills it in.
// Call stop() to remove the hint and its listeners.
```

**On the server**

Always check again on the server. Browser checks are only a convenience. The server is also the place for the full disposable list.

```js
import { check, normalize } from "mailsure";
import { disposableDomains } from "mailsure/disposable";

app.post("/signup", async (req, res) => {
  const result = check(req.body.email, { allowDisposable: false, disposableDomains });
  if (!result.valid) {
    return res.status(400).json({ error: `Invalid email (${result.reason})` });
  }

  // One account per person: "John.Doe+promo@googlemail.com" and "johndoe@gmail.com" match.
  const key = normalize(result.email, { canonical: true });
  if (await db.users.exists({ emailKey: key })) {
    return res.status(409).json({ error: "This email is already registered" });
  }

  await db.users.create({ email: result.email, emailKey: key });
  await sendConfirmationEmail(result.email);
  res.status(201).end();
});
```

## API

| Function | Returns | What it does |
|---|---|---|
| `check(email, options?)` | `CheckResult` | Everything below in one call |
| `isEmail(email, options?)` | `boolean` | True when `check(email, options).valid` is true |
| `suggest(email, options?)` | `string \| undefined` | The corrected address when the domain looks like a typo |
| `isDisposable(emailOrDomain, options?)` | `boolean` | True for disposable email services, including their subdomains |
| `isRole(email)` | `boolean` | True for role addresses such as `admin@` or `support+x@` |
| `isFree(emailOrDomain)` | `boolean` | True for free mailbox providers |
| `normalize(email, options?)` | `string` | Trims and lowercases the domain; `{ canonical: true }` for duplicate checks |

None of them throw, whatever you pass in.

`check` returns:

| Field | Type | Meaning |
|---|---|---|
| `valid` | `boolean` | The address passed every check you asked for |
| `email` | `string` | The address, trimmed, with the domain lowercased |
| `local` | `string` | The part before the `@` |
| `domain` | `string` | The part after the `@`, lowercased |
| `reason` | `string` | Only when `valid` is false: `"empty"`, `"syntax"`, `"too-long"`, `"domain"`, `"tld"`, `"disposable"` or `"role"` (and `"mx"` from `checkDeliverable`) |
| `suggestion` | `string` | The full corrected address, when the domain looks like a typo |
| `disposable` | `boolean` | The domain is a disposable email service |
| `role` | `boolean` | The address belongs to a role or team, not a person |
| `free` | `boolean` | The domain is a free mailbox provider |

The built-in lists are exported too: `DISPOSABLE_DOMAINS`, `FREE_DOMAINS`, `POPULAR_DOMAINS` and `ROLE_LOCAL_PARTS`.

Everything else lives in its own entry point, so you only load what you use:

| Import | Exports | Runs in |
|---|---|---|
| `mailsure` | Everything above | Anywhere |
| `mailsure/disposable` | [`disposableDomains`, `isDisposable`](#full-disposable-list): about 10,500 disposable domains | Anywhere (best on the server) |
| `mailsure/react` | [`useEmailCheck`](#react-hook), `createEmailChecker` | React 16.8 or later |
| `mailsure/dom` | [`attachEmailHint`](#dom-helper), `createEmailChecker` | Browsers |
| `mailsure/dns` | [`hasMx`, `checkDeliverable`](#dns-checks) | Node.js |

### What counts as valid

- At most 254 characters in total and 64 before the `@`.
- The local part uses letters, digits and ``!#$%&'*+/=?^_`{|}~-``, with dots between them (no leading, trailing or double dots). Quoted local parts such as `"john doe"@example.com` are accepted.
- The domain has at least two labels. Each label is 1–63 letters, digits or hyphens, and does not start or end with a hyphen.
- The top-level domain is at least two letters, or punycode (`xn--`).
- Spaces, a missing `@` and extra `@` signs (outside quotes) are rejected.

### Canonical forms

`normalize(email, { canonical: true })` lowercases the address and applies the rules of known providers:

| Provider | Rule | Example |
|---|---|---|
| Gmail, Googlemail | Removes dots and `+tag`, maps to `gmail.com` | `John.Doe+news@googlemail.com` → `johndoe@gmail.com` |
| Outlook, Hotmail, Live, MSN | Removes `+tag` | `ana+shop@outlook.com` → `ana@outlook.com` |
| iCloud, me.com, mac.com | Removes `+tag` | `ana+x@icloud.com` → `ana@icloud.com` |
| Proton, Fastmail | Removes `+tag` | `ana+x@proton.me` → `ana@proton.me` |
| Yahoo | Removes `-keyword` | `ana-shop@yahoo.com` → `ana@yahoo.com` |
| Others | Lowercases only | `Ana+x@Example.com` → `ana+x@example.com` |

Use the canonical form to find duplicate accounts. Store it next to the address the user typed, and always send mail to the address they typed.

## Options

| Option | Default | What it does |
|---|---|---|
| `allowDisposable` | `true` | When `false`, disposable addresses are invalid with reason `"disposable"`. They are always flagged in `disposable` |
| `allowRole` | `true` | When `false`, role addresses are invalid with reason `"role"`. They are always flagged in `role` |
| `allowIp` | `false` | Accept IP address domains such as `user@[192.0.2.1]` and `user@[IPv6:2001:db8::1]` |
| `allowUnicode` | `true` | Accept Unicode in the local part and domain. When `false`, only ASCII (punycode domains still pass) |
| `domains` | `[]` | Extra domains to suggest, such as your company's domain or your users' common providers |
| `disposableDomains` | `[]` | Extra disposable domains, as an array or a set of lowercase domains (such as the [full list](#full-disposable-list)). Subdomains match too |

`suggest` accepts `domains` and `disposableDomains`. `isDisposable` accepts `disposableDomains`.

## Full disposable list

The main entry knows about 230 well-known disposable services, which keeps it small for browsers. `mailsure/disposable` has about 10,500: the community-maintained [disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains) list merged with mailsure's own. A workflow checks for upstream changes every week, so new releases carry a fresh list.

```js
import { check } from "mailsure";
import { disposableDomains, isDisposable } from "mailsure/disposable";

isDisposable("ana@0-mail.com");          // true
isDisposable("ana@inbox.0-mail.com");    // true: subdomains match

check(email, { allowDisposable: false, disposableDomains });
// { valid: false, reason: "disposable", disposable: true, ... }
```

| Export | Type | What it is |
|---|---|---|
| `disposableDomains` | `{ has, size, [Symbol.iterator] }` | The full list as a read-only set. Pass it as the `disposableDomains` option of `check`, `isEmail`, `isDisposable` or the React and DOM helpers |
| `isDisposable(emailOrDomain)` | `boolean` | True for domains on the full list and their subdomains. Never throws |

The full list adds about 60 KB gzipped, so import it where size doesn't matter: on the server, or in an API route. It's turned into a `Set` the first time you use it, and each lookup takes constant time.

The list includes look-alike domains such as `gmial.com`, registered to catch typos. With the full list, these are flagged as disposable and still get their "Did you mean gmail.com?" suggestion, because the person almost always meant the real provider.

## React hook

`mailsure/react` checks an input as the user types. It waits until typing stops (300 ms by default) before checking, so it doesn't run on every keystroke. React is an optional peer dependency: install it as usual, and the other entries never load it.

```jsx
import { useEmailCheck } from "mailsure/react";

const { result, suggestion, accept } = useEmailCheck(email, { allowDisposable: false });
```

| Returns | Type | Meaning |
|---|---|---|
| `result` | `CheckResult \| undefined` | The `check` result for the current value. `undefined` while the user is typing, when the field is empty, and during server rendering |
| `suggestion` | `string \| undefined` | The corrected address, when the domain looks like a typo |
| `accept()` | `string \| undefined` | Returns the suggestion so you can set it as the value, and hides it |

Options: everything `check` takes, plus `delay` in milliseconds. Inline option objects are fine; the hook always uses the latest ones.

## DOM helper

`mailsure/dom` adds "Did you mean …?" to a plain HTML input. It checks 300 ms after typing stops and right away when the field loses focus. A click on the suggestion fills it in and sends an `input` event, so your other listeners see the new value. It touches the DOM only when you call it, so it's safe to import in code that also runs on a server.

```js
import { attachEmailHint } from "mailsure/dom";

const stop = attachEmailHint(input, {
  hintElement: document.querySelector("#email-hint"), // optional: where to show the hint
  onSuggestion: (suggestion) => console.log(suggestion),
});
```

| Option | Default | What it does |
|---|---|---|
| `hintElement` | a new `<div class="mailsure-hint">` after the input | Where to show the hint. `null` shows nothing, for when you only want `onSuggestion` |
| `onSuggestion` | none | Called with the suggestion (and the `check` result) whenever it changes, and with `undefined` when it goes away |
| `delay` | `300` | Milliseconds to wait after the last keystroke |
| `prefix`, `suffix` | `"Did you mean "`, `"?"` | The text around the suggested address, for other languages |

Also takes every `check` option. The suggestion is a `<button class="mailsure-hint-fix">` for styling, and the address is always inserted as text, never as HTML. `attachEmailHint` returns a function that removes the hint and its listeners. In React, use the hook instead: React doesn't see values set from outside.

For other frameworks, `createEmailChecker(onResult, delay)` from `mailsure/dom` or `mailsure/react` is the debounced check behind both helpers: call `update(value, options)` on input, `flush(value, options)` on blur and `cancel()` on teardown.

## DNS checks

`mailsure/dns` asks DNS whether a domain can receive mail. It uses `node:dns`, so it works in Node.js (and in runtimes that provide `node:dns`), not in browsers.

```js
import { hasMx, checkDeliverable } from "mailsure/dns";

await hasMx("gmail.com");               // true
await hasMx("ana@example.com");         // false: example.com publishes a "null MX"
await hasMx("no-such-domain.invalid");  // false

const result = await checkDeliverable("ana@example.com", { timeout: 3000 });
// { valid: false, reason: "mx", mx: false, ... }
```

| Function | Returns | What it does |
|---|---|---|
| `hasMx(domainOrEmail, options?)` | `Promise<boolean \| null>` | `true` when the domain has MX records, or an A/AAAA record (the implicit MX in RFC 5321). `false` when the domain does not exist, has no records, or publishes a null MX (RFC 7505). `null` when DNS failed or timed out, so the answer is unknown |
| `checkDeliverable(email, options?)` | `Promise<CheckResult & { mx }>` | Runs `check`, then `hasMx` for valid addresses. A `false` makes the address invalid with reason `"mx"`; `null` keeps the result of `check` |

Options: `timeout` in milliseconds (default `5000`) and `resolver`, any object with `resolveMx`, `resolve4` and `resolve6` methods, for a custom DNS server or for tests. `checkDeliverable` also takes all `check` options. Neither function throws.

Treat `null` as "let them through": a slow DNS server should not block a real user.

## Notes

- No library can prove a mailbox exists. Syntax checks and lists catch mistakes and throwaway addresses, and an MX record shows the domain accepts mail, but only a confirmation email shows that a person reads the inbox.
- Typo suggestions are hints. They cover popular mailbox providers and TLDs that don't exist (`.con`, `.cmo`), and they leave unknown domains alone, but a real domain can look like a typo of a popular one. Ask; don't auto-correct.
- No disposable list is complete. New throwaway domains appear every day, so use the [full list](#full-disposable-list) on the server and add your own with `disposableDomains`.
- Role and free addresses belong to real people too. Flag them, or use them for scoring, rather than blocking them by default.

## Contributing

**mailsure is open source and contributions are welcome.** Good places to start:

- **Disposable domains**: add missing ones to the [upstream community list](https://github.com/disposable-email-domains/disposable-email-domains), and mailsure picks them up within a week. Well-known services that belong in the small built-in list go in `src/data.ts`, with a link that shows it is a throwaway email service.
- **Typos and providers**: a common typo that isn't caught, or a correct domain that gets a wrong suggestion. Popular providers in your country are especially welcome.
- **Bugs**: an address that is accepted or rejected when it shouldn't be, reported in [Issues](https://github.com/ckgiri/mailsure/issues).

```bash
git clone https://github.com/ckgiri/mailsure.git
cd mailsure
npm install
npm test
```

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup, the project layout and the rules that keep mailsure reliable. Questions and ideas are welcome in [Discussions](https://github.com/ckgiri/mailsure/discussions), and everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Sponsors

**Free and open source, MIT-licensed.** If this project saves you or your team time, sponsoring is the best way to give back. It funds maintenance, security fixes and new features across all my open-source packages, so they stay reliable, independent and free for everyone.

<p>
  <a href="https://github.com/sponsors/ckgiri"><img src="https://img.shields.io/badge/Sponsor-ckgiri-ea4aaa?logo=githubsponsors&logoColor=white" alt="Sponsor ckgiri on GitHub"></a>
</p>

| Sponsor as | You get |
|---|---|
| **A company** | Your logo here, with a link to your site, and early answers on issues that affect you |
| **An individual** | Your name here, and my thanks |

Thank you to everyone who supports this work. Your logo or name could be the first one here: [become a sponsor](https://github.com/sponsors/ckgiri).

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © CK Giri

The full disposable list comes from [disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains), dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Thank you to its maintainers. See [NOTICE](NOTICE).
