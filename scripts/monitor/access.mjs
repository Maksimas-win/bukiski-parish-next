// Tells a site that is down apart from a site that only refused or did not
// reach this GitHub runner.
//
// Since October most alerts were the same: the very first request to BOTH sites
// failed with "fetch failed" (sometimes HTTP 403 or 307 from the Hostinger CDN),
// stayed failed for the 20-second retry, and the next run on another runner
// passed. Such failures are re-checked on fresh runners (see
// .github/workflows/site-monitor.yml) and become an incident only when every
// runner sees them.

/**
 * Time for one TCP connection attempt per address. GitHub runners have an IPv6
 * address but no IPv6 route, so Node tries the CDN's IPv4 and IPv6 addresses in
 * turn and by default gives each IPv4 attempt only 250 ms; a slower handshake
 * then ends as "fetch failed (ETIMEDOUT …; ENETUNREACH …)" within half a second
 * although the site is up (seen 2026-12-20 on a runner that DNS sent to the
 * CDN's US edges). 2.5 s leaves room for one lost SYN to be resent and stays
 * well inside undici's 10-second connect timeout.
 */
export const CONNECT_ATTEMPT_TIMEOUT_MS = 2500;

/** HTTP answers the CDN gives a client it does not trust: forbidden, a challenge redirect, rate limiting. */
const REFUSAL_STATUSES = new Set([403, 307, 429]);

/** True when the request got no usable answer for reasons of access rather than content: no HTTP response at all, or a refusal status. */
export function isAccessFailure(response) {
  return !response || response.status === 0 || REFUSAL_STATUSES.has(response.status);
}

/** "fetch failed" alone does not say whether DNS, TCP or TLS failed; undici keeps that in error.cause. */
export function describeNetworkError(error) {
  if (error?.name === 'TimeoutError') return 'timeout';
  const cause = error?.cause;
  const causes = Array.isArray(cause?.errors) && cause.errors.length ? cause.errors : cause ? [cause] : [];
  const parts = causes
    .map(item => [item.code, item.message].filter(Boolean).join(': ') || String(item))
    .filter(Boolean);
  const message = String(error?.message || error);
  return parts.length ? `${message} (${[...new Set(parts)].join('; ')})` : message;
}

/** Status for a report line; adds the server header of refusals (hcdn = Hostinger CDN). */
export function describeResponse(response) {
  if (!response) return 'no response';
  if (response.status === 0) return response.error || 'no response';
  const server = response.headers?.get?.('server');
  return REFUSAL_STATUSES.has(response.status) && server ? `${response.status}, server ${server}` : String(response.status);
}

/**
 * Combines the first runner's result with the re-checks from fresh runners.
 * Called only when every failure of the first runner was an access failure.
 * One clean re-check is enough to call it a refusal of that runner, not an outage.
 */
export function mergeRechecks(first, rechecks) {
  const firstSummary = first.failures.map(item => `${item.id} ${item.detail}`).join('; ');
  const clean = rechecks.filter(result => result.failures.length === 0);
  const latest = [first, ...rechecks].map(result => result.checkedAt).sort().at(-1);
  if (clean.length > 0) {
    return {
      mode: first.mode,
      checkedAt: latest,
      failures: [],
      notes: [
        ...clean[0].notes,
        `first runner was refused (${firstSummary}); fresh runners: ${clean.length} of ${rechecks.length} passed`
      ],
      refusedRunner: true
    };
  }
  if (rechecks.length === 0) {
    return { mode: first.mode, checkedAt: latest, failures: first.failures, notes: [...first.notes, 'fresh-runner re-checks produced no result; reported as seen by the first runner'] };
  }
  // What the fresh runners see now is the incident; the first runner's view goes into the notes.
  const byId = new Map();
  for (const item of rechecks.flatMap(result => result.failures)) if (!byId.has(item.id)) byId.set(item.id, item);
  const failures = [...byId.values()];
  return {
    mode: first.mode,
    checkedAt: latest,
    failures,
    notes: [
      ...rechecks[0].notes,
      `first runner: ${firstSummary}`,
      `confirmed on ${rechecks.length} fresh runners: ${rechecks.map(result => result.failures.map(item => `${item.id} ${item.detail}`).join('; ')).join(' | ')}`
    ]
  };
}
