/**
 * The page a parent or guardian opens from their email. Plain HTML with no scripts or
 * external resources; the token in the URL is the only credential, so the page is never
 * cached and never sends a referrer.
 */
const ROLE_NOUNS: Record<string, string> = { stylist: 'stylist', maker: 'independent maker' };

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}

function page(title: string, body: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(title)} · FitCheck</title>
<style>
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #f7f5f2; color: #1f1d1a; line-height: 1.5; }
  main { max-width: 34rem; margin: 0 auto; padding: 2.5rem 1.25rem; }
  h1 { font-size: 1.6rem; line-height: 1.25; margin: 0 0 1rem; }
  p, li { font-size: 1rem; }
  ul { padding-left: 1.25rem; }
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.5rem; }
  button { font: inherit; font-weight: 600; min-height: 44px; padding: 0.6rem 1.4rem; border-radius: 999px; cursor: pointer; }
  .approve { background: #1f1d1a; color: #ffffff; border: 2px solid #1f1d1a; }
  .decline { background: #ffffff; color: #1f1d1a; border: 2px solid #1f1d1a; }
  button:focus-visible { outline: 3px solid #1f5fbf; outline-offset: 2px; }
  .muted { color: #57534e; font-size: 0.9rem; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

export function parentalRequestPage(role: string, action: string) {
  const noun = escapeHtml(ROLE_NOUNS[role] ?? role);
  return page('Approve a FitCheck role', `
<h1>Your child asked to be verified as a ${noun}</h1>
<p>FitCheck (Wearence) is a community for sharing, caring for and repairing clothes. Someone under 18 gave this email address as their parent or guardian.</p>
<p>If you approve:</p>
<ul>
  <li>Our team reviews the links they shared before anything changes.</li>
  <li>Their account keeps the protections for under-18s: a private profile, no messages from people they do not follow back, and no promoted content.</li>
  <li>Brand and store accounts stay closed to under-18s.</li>
</ul>
<form method="post" action="${escapeHtml(action)}">
  <div class="actions">
    <button class="approve" type="submit" name="decision" value="approve">Approve</button>
    <button class="decline" type="submit" name="decision" value="decline">Decline</button>
  </div>
</form>
<p class="muted">If you do not know who this is, close this page and nothing will change.</p>`);
}

export function parentalResultPage(kind: 'approved' | 'declined' | 'decided' | 'expired' | 'invalid') {
  const content = {
    approved: ['Thank you, you approved this', 'Our team will now review their links. They will see the outcome in the app.'],
    declined: ['You declined this', 'Their account stays as it is, without the role. Nothing else changes.'],
    decided: ['A decision was already recorded', 'This link has already been used. Nothing else is needed.'],
    expired: ['This link has expired', 'They can send you a new one from the app if they still want the role.'],
    invalid: ['This link is not valid', 'Check you opened the full link from the email, or ask them to send a new one.'],
  }[kind];
  return page(content[0], `<h1>${escapeHtml(content[0])}</h1><p>${escapeHtml(content[1])}</p>`);
}
