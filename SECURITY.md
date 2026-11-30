# Security policy

Thank you for helping keep mailsure and the apps that use it safe.

## Supported versions

Security fixes go into the latest release. Please upgrade to the newest version before reporting.

## Report a vulnerability privately

Please **don't open a public issue** for a vulnerability. Report it through [GitHub's private vulnerability reporting](https://github.com/ckgiri/mailsure/security/advisories/new), or email **ckgdev@gmail.com**.

Include the mailsure version, the runtime, the input and the options you used, and what happened. You'll get an acknowledgement, a fix as soon as possible, and credit in the release notes if you'd like.

## What counts as a vulnerability

| Report privately | Open a normal issue |
|---|---|
| An address that `check` reports as valid but contains line breaks or other characters that could inject email headers | An address with the wrong result |
| An input that makes `check` or `suggest` hang or run for a long time | A missed typo or a wrong suggestion |
| A way to make `mailsure/dns` look up hosts other than the address's domain | A disposable domain to add |
|  | A feature you'd like |
