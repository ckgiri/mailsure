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
  <a href="#installation">Installation</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#api">API</a> ·
  <a href="#options">Options</a> ·
  <a href="#dns-checks">DNS checks</a> ·
  <a href="#contributing">Contributing</a>
</p>

</div>

**mailsure** is a lightweight, zero-dependency library that checks email addresses at signup. It validates the syntax, suggests fixes for typos like `gmial.com`, and flags disposable, role and free addresses. It runs in Node.js, browsers and edge runtimes.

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
- 🗑️ **Disposable addresses**: about 230 well-known throwaway email services, subdomains included
- 👥 **Role addresses**: `admin@`, `support@`, `noreply@` and other shared inboxes
- 🆓 **Free providers**: tells Gmail, Outlook, Yahoo and Rediffmail users apart from work addresses
- 🔁 **Duplicate detection**: canonical forms for Gmail dots, `+tags` and `googlemail.com`
- 🌍 **Unicode**: international addresses such as `user@例え.jp`
- 📡 **Optional MX check**: ask DNS whether the domain can receive mail (Node.js)
- ⚡ **Fast and safe**: linear time, never throws, tested against inputs built to slow it down
- 📦 **Zero dependencies**: about 7 KB gzipped, with TypeScript types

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
import { check } from "mailsure";

function EmailField() {
  const [email, setEmail] = useState("");
  const [hint, setHint] = useState();

  return (
    <label>
      Email
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => setHint(check(email).suggestion)}
      />
      {hint && (
        <button type="button" onClick={() => { setEmail(hint); setHint(undefined); }}>
          Did you mean {hint}?
        </button>
      )}
    </label>
  );
}
```

**Plain JavaScript**

```js
import { suggest } from "mailsure";

input.addEventListener("blur", () => {
  const fix = suggest(input.value);
  hint.textContent = fix ? `Did you mean ${fix}?` : "";
});
```

**On the server**

Always check again on the server. Browser checks are only a convenience.

```js
import { check, normalize } from "mailsure";

app.post("/signup", async (req, res) => {
  const result = check(req.body.email, { allowDisposable: false });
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
| `disposableDomains` | `[]` | Extra disposable domains. Subdomains match too |

`suggest` accepts `domains` and `disposableDomains`. `isDisposable` accepts `disposableDomains`.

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
- The disposable list holds well-known services only. New throwaway domains appear every day, so add your own with `disposableDomains`.
- Role and free addresses belong to real people too. Flag them, or use them for scoring, rather than blocking them by default.

## Contributing

**mailsure is open source and contributions are welcome.** Good places to start:

- **Disposable domains**: open a pull request adding a domain to `src/data.ts`, with a link that shows it is a throwaway email service.
- **Typos and providers**: a common typo that isn't caught, or a correct domain that gets a wrong suggestion. Popular providers in your country are especially welcome.
- **Bugs**: an address that is accepted or rejected when it shouldn't be, reported in [Issues](https://github.com/ckgiri/mailsure/issues).

```bash
git clone https://github.com/ckgiri/mailsure.git
cd mailsure
npm install
npm test
```

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup, the project layout and the rules that keep mailsure reliable. Questions and ideas are welcome in [Discussions](https://github.com/ckgiri/mailsure/discussions), and everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © CK Giri
