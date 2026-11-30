/**
 * Popular mailbox domains used for typo suggestions, most popular first.
 * Order matters: on a tie, the earlier domain wins.
 */
export const POPULAR_DOMAINS: readonly string[] = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
  "googlemail.com",
  "yahoo.co.in",
  "yahoo.in",
  "rediffmail.com",
  "live.com",
  "msn.com",
  "aol.com",
  "me.com",
  "mac.com",
  "protonmail.com",
  "proton.me",
  "pm.me",
  "zoho.com",
  "zohomail.com",
  "zohomail.in",
  "ymail.com",
  "yahoo.co.uk",
  "hotmail.co.uk",
  "live.co.uk",
  "gmx.com",
  "gmx.de",
  "gmx.net",
  "mail.com",
  "yandex.com",
  "yandex.ru",
  "mail.ru",
  "qq.com",
  "163.com",
  "126.com",
  "naver.com",
  "hey.com",
  "fastmail.com",
  "tutanota.com",
  "tuta.io",
  "web.de",
  "orange.fr",
  "comcast.net",
  "verizon.net",
  "att.net",
  "btinternet.com",
  "sky.com",
];

/** Free mailbox providers (consumer webmail and large ISPs). */
export const FREE_DOMAINS: readonly string[] = [
  ...POPULAR_DOMAINS,
  // Google, Microsoft, Apple, Yahoo regional and legacy domains
  "hotmail.fr", "hotmail.de", "hotmail.it", "hotmail.es", "hotmail.ca", "hotmail.com.au",
  "hotmail.co.in", "outlook.in", "outlook.fr", "outlook.de", "outlook.co.uk", "live.in",
  "live.ca", "live.fr", "live.de", "live.it", "live.com.au", "windowslive.com", "passport.com",
  "yahoo.ca", "yahoo.fr", "yahoo.de", "yahoo.it", "yahoo.es", "yahoo.com.au", "yahoo.com.br",
  "yahoo.co.jp", "yahoo.com.sg", "yahoo.com.ph", "yahoo.co.id", "rocketmail.com", "aim.com",
  "protonmail.ch", "proton.ch", "tutanota.de", "tuta.com", "tutamail.com", "rediff.com",
  // Other webmail
  "email.com", "usa.com", "gmx.us", "gmx.co.uk", "gmx.at", "gmx.ch", "hushmail.com",
  "mailfence.com", "posteo.de", "posteo.net", "mailbox.org", "runbox.com", "disroot.org",
  "inbox.com", "zoho.in", "ya.ru", "yandex.by", "yandex.kz", "yandex.ua", "inbox.ru",
  "list.ru", "bk.ru", "rambler.ru", "daum.net", "hanmail.net", "sina.com", "sina.cn",
  "sohu.com", "yeah.net", "foxmail.com", "libero.it", "virgilio.it", "tiscali.it",
  "laposte.net", "free.fr", "sfr.fr", "wanadoo.fr", "t-online.de", "freenet.de",
  "seznam.cz", "wp.pl", "o2.pl", "interia.pl", "onet.pl", "bol.com.br", "uol.com.br",
  "terra.com.br", "abv.bg", "ukr.net",
  // ISPs
  "sbcglobal.net", "bellsouth.net", "cox.net", "charter.net", "earthlink.net", "juno.com",
  "optonline.net", "frontier.com", "windstream.net", "shaw.ca", "rogers.com", "sympatico.ca",
  "bigpond.com", "optusnet.com.au", "xtra.co.nz", "virginmedia.com", "ntlworld.com",
  "talktalk.net", "blueyonder.co.uk",
];

/**
 * Well-known disposable and temporary email domains. Subdomains match too.
 * Only services that exist to hand out throwaway inboxes are listed.
 *
 * This hand-curated list is built into the main entry. `mailsure/disposable`
 * merges it with the much larger community list in src/disposable-list.ts.
 */
export const DISPOSABLE_DOMAINS: readonly string[] = [
  // Mailinator and its alternate domains
  "mailinator.com", "mailinator.net", "mailinator.org", "mailinator2.com", "mailinater.com",
  "notmailinator.com", "binkmail.com", "bobmail.info", "chammy.info", "devnullmail.com",
  "letthemeatspam.com", "mailismagic.com", "monumentmail.com", "reallymymail.com",
  "safetymail.info", "sendspamhere.com", "sogetthis.com", "spamhereplease.com",
  "spamherelots.com", "spamthisplease.com", "streetwisemail.com", "suremail.info",
  "thisisnotmyrealemail.com", "tradermail.info", "veryrealemail.com", "zippymail.info",
  "putthisinyourspamdatabase.com", "mailtothis.com", "uggsrock.com",
  // 10 Minute Mail and similar
  "10minutemail.com", "10minutemail.net", "10minutemail.org", "10minutemail.de",
  "10minutemail.co.uk", "20minutemail.com", "zehnminutenmail.de", "minuteinbox.com",
  "10mail.org", "mvrht.com", "mvrht.net",
  // Guerrilla Mail
  "guerrillamail.com", "guerrillamail.net", "guerrillamail.org", "guerrillamail.biz",
  "guerrillamail.de", "guerrillamail.info", "guerrillamailblock.com", "grr.la",
  "sharklasers.com", "pokemail.net", "spam4.me",
  // YOPmail and its alternate domains
  "yopmail.com", "yopmail.net", "yopmail.fr", "cool.fr.nf", "jetable.fr.nf",
  "courriel.fr.nf", "moncourrier.fr.nf", "monemail.fr.nf", "monmail.fr.nf",
  "nospam.ze.tc", "nomail.xl.cx", "mega.zik.dj", "speed.1s.fr",
  // Temp Mail family
  "temp-mail.org", "temp-mail.io", "temp-mail.ru", "tempmail.com", "tempmail.net",
  "tempmailo.com", "tempail.com", "tempr.email", "tempinbox.com", "tempinbox.co.uk",
  "tempemail.net", "tempmailaddress.com", "temporary-mail.net", "temporaryemail.net",
  "temporaryinbox.com", "tempomail.fr", "tempsky.com", "tempymail.com", "tempalias.com",
  "tmpmail.org", "tmpmail.net", "mytemp.email", "mail-temporaire.fr",
  // 1secmail
  "1secmail.com", "1secmail.org", "1secmail.net", "esiix.com", "wwjmp.com", "xojxe.com",
  "yoggm.com",
  // Fake Mail Generator
  "fakemailgenerator.com", "armyspy.com", "cuvox.de", "dayrep.com", "einrot.com",
  "fleckens.hu", "gustr.com", "jourrapide.com", "rhyta.com", "superrito.com", "teleworm.us",
  // Trash Mail family
  "trashmail.com", "trashmail.net", "trashmail.de", "trashmail.me", "trashmail.at",
  "trashmail.io", "trashmail.ws", "trash-mail.at", "trash-mail.com", "trash-mail.de",
  "trashmailer.com", "trashymail.com", "trashymail.net", "mytrashmail.com", "trashdevil.com",
  "trashdevil.de", "mailtrash.net", "kurzepost.de", "objectmail.com", "proxymail.eu",
  "rcpt.at", "wegwerfmail.de", "wegwerfmail.net", "wegwerfmail.org", "wegwerfemail.de",
  "sofort-mail.de",
  // Jetable
  "jetable.org", "jetable.net", "jetable.com",
  // Spam Gourmet and other forwarding throwaways
  "spamgourmet.com", "spamgourmet.net", "spamgourmet.org",
  // Other well-known services
  "maildrop.cc", "getnada.com", "nada.email", "dispostable.com", "throwawaymail.com",
  "throwawayemailaddress.com", "fakeinbox.com", "mailnesia.com", "mintemail.com",
  "mohmal.com", "emailondeck.com", "burnermail.io", "discard.email", "discardmail.com",
  "discardmail.de", "mailcatch.com", "mailexpire.com", "mailnull.com", "spamex.com",
  "mailforspam.com", "0-mail.com", "0815.ru", "anonbox.net", "emailfake.com",
  "generator.email", "harakirimail.com", "inboxkitten.com", "mailpoof.com", "moakt.com",
  "moakt.cc", "dropmail.me", "emltmp.com", "mailsac.com", "getairmail.com",
  "mailmetrash.com", "kasmail.com", "filzmail.com", "spambog.com", "spambog.de",
  "spambog.ru", "deadaddress.com", "mailmoat.com", "spamfree24.org", "spamdecoy.net",
  "spamspot.com", "spaml.com", "spaml.de", "fakemail.net", "inboxbear.com",
  "crazymailing.com", "disbox.net", "disbox.org", "dodgeit.com", "dodgit.com",
  "getonemail.com", "haltospam.com", "mailin8r.com", "mailscrap.com", "mailzilla.com",
  "nobulk.com", "noclickemail.com", "nogmailspam.info", "nomail2me.com", "nospamfor.us",
  "nowmymail.com", "pookmail.com", "quickinbox.com", "spamavert.com", "spambox.info",
  "spambox.us", "spamcero.com", "spamcorptastic.com", "spamday.com", "spamify.com",
  "spaminator.de", "spammotel.com", "spamtrail.com", "twinmail.de", "wh4f.org",
  "willselfdestruct.com", "wuzup.net", "wuzupmail.net", "yuurok.com", "zoemail.org",
  "smashmail.de", "mt2014.com", "mt2015.com", "thankyou2010.com", "trash2009.com",
  "mailto.plus", "fexpost.com", "fexbox.org", "rover.info", "chitthi.in", "fextemp.com",
  "merepost.com", "incognitomail.com",
];

/** Local parts that belong to a role or team, not a person. */
export const ROLE_LOCAL_PARTS: readonly string[] = [
  "abuse", "accounts", "accounting", "admin", "administrator", "all", "billing", "careers",
  "compliance", "contact", "contactus", "contact-us", "customercare", "customerservice",
  "customer-service", "devnull", "dns", "enquiries", "enquiry", "everyone", "feedback",
  "finance", "ftp", "hello", "help", "helpdesk", "hostmaster", "hr", "info", "inquiries",
  "inquiry", "it", "jobs", "legal", "list", "mail", "mailer-daemon", "marketing", "media",
  "news", "newsletter", "no-reply", "noreply", "do-not-reply", "donotreply", "null",
  "office", "orders", "postmaster", "press", "privacy", "recruitment", "root", "sales",
  "security", "service", "staff", "support", "sysadmin", "team", "tech",
  "webmaster", "www",
];

/** Public suffixes with two labels, used to split a domain into name and suffix. */
export const TWO_LEVEL_SUFFIXES: readonly string[] = [
  "co.in", "net.in", "org.in", "firm.in", "gen.in", "ind.in", "ac.in", "edu.in", "gov.in",
  "res.in", "co.uk", "org.uk", "me.uk", "ac.uk", "gov.uk", "ltd.uk", "plc.uk", "com.au",
  "net.au", "org.au", "edu.au", "co.nz", "org.nz", "co.za", "co.jp", "ne.jp", "or.jp",
  "ac.jp", "com.br", "com.cn", "com.sg", "com.my", "com.ph", "co.id", "com.mx", "com.ar",
  "com.tr", "com.hk", "com.tw", "co.kr", "com.pk", "com.bd", "com.np", "com.lk", "co.il",
];

/** Second-level labels that usually start a two-label public suffix (co.in, com.au). */
export const SECOND_LEVEL_LABELS: readonly string[] = [
  "co", "com", "net", "org", "ac", "edu", "gov", "ne", "or",
];

/**
 * TLDs that do not exist and are always typos. These are fixed for any domain,
 * not only for known mailbox providers.
 */
export const TLD_TYPOS: Readonly<Record<string, string>> = {
  con: "com", cmo: "com", ocm: "com", comm: "com", vom: "com", xom: "com", cpm: "com",
  cim: "com", coom: "com", comn: "com", ccom: "com", conm: "com", copm: "com", clm: "com",
  nte: "net", ner: "net", nett: "net", nwt: "net", ogr: "org", orgg: "org",
  rog: "org", prg: "org", irg: "org", "co.inn": "co.in", "co.ukk": "co.uk",
};
