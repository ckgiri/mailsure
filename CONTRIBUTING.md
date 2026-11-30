# Contributing to mailsure

Thanks for helping! mailsure catches bad email addresses at signup. Every domain, typo and test case added makes signups cleaner for everyone using it.

Have a question or an idea? Start a [discussion](https://github.com/ckgiri/mailsure/discussions).

## Ways to contribute

| You can… | How |
|---|---|
| Report an address with the wrong result | [Open a "Wrong result" issue](https://github.com/ckgiri/mailsure/issues/new?template=wrong-result.yml). Use a made-up local part, never a real person's address |
| Add a disposable email domain | Open a PR adding it to `src/data.ts`, or [suggest it in an issue](https://github.com/ckgiri/mailsure/issues/new?template=disposable-domain.yml), with a link showing it's a throwaway service |
| Add popular email providers from your country | Open a PR adding them to `src/data.ts`, with typo tests |
| Suggest a feature | [Open a feature request](https://github.com/ckgiri/mailsure/issues/new?template=feature-request.yml) |
| Improve the docs | Typos, clearer wording, better examples. Small PRs are welcome without an issue |

New here? Look for issues labelled [good first issue](https://github.com/ckgiri/mailsure/labels/good%20first%20issue).

## Set up

You need Node.js 18 or later.

```bash
git clone https://github.com/ckgiri/mailsure.git
cd mailsure
npm install
npm test           # all tests
npm run typecheck  # TypeScript
npm run build      # builds dist/
```

## Project layout

| Path | What's in it |
|---|---|
| [src/index.ts](src/index.ts) | The public API: `check`, `isEmail`, `suggest`, `normalize` and the list helpers |
| [src/syntax.ts](src/syntax.ts) | The address parser |
| [src/suggest.ts](src/suggest.ts) | Typo suggestions and edit distance |
| [src/data.ts](src/data.ts) | Popular, free, disposable and role lists, and TLD typos |
| [src/dns.ts](src/dns.ts) | MX checks (`mailsure/dns`, Node.js only) |
| [test/](test/) | Tests. DNS tests use a fake resolver, never the network |

## Rules that keep mailsure reliable

1. **No false suggestions.** A wrong "did you mean?" on a real domain is worse than a missed typo. Add a near-miss test (a real domain that must not change) for every new suggestion.
2. **Evidence for lists.** Every disposable domain needs a link showing it's a throwaway email service. Never add a company, ISP, school or government domain.
3. **The main entry stays browser-safe.** No Node.js APIs outside `src/dns.ts`.
4. **Stay linear.** The parser scans characters; no backtracking regexes over addresses. Hostile-input tests must stay fast.
5. **Tests never use the network,** and never contain real people's addresses.
6. **No escape sequences for invisible characters.** Write them as numeric code points (`String.fromCodePoint(0x200b)`, `cp === 0x202e`). Escapes have a way of turning into the real, invisible characters in source files.

## Tests

For every change, add:

- the case that must be caught,
- a near miss that must be left alone (a real domain, a valid address),
- for list changes, a test that the new domain is detected.

Run `npm test` and `npm run typecheck` before opening a PR.

## Pull requests

- Keep each PR focused on one thing; several small PRs beat one large one.
- Describe what changed and why, with an example input and output.
- All checks must pass: CI runs the type check, tests and build on Node 18, 20, 22 and 24.
- Don't bump the version or edit the changelog; that happens at release time.

## Releases

A maintainer adds a section for the new version at the top of [CHANGELOG.md](CHANGELOG.md), bumps the version and publishes to npm.

## Code of conduct

Be kind and assume good intent. Everyone taking part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).
