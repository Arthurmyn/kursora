// Error reporting with Sentry, only when NEXT_PUBLIC_SENTRY_DSN is set (create a free project at sentry.io).
// The SDK is loaded on demand, so builds without a DSN do not ship it. No personal data is sent:
// no IP-based user, no email, no request bodies, and query strings are removed from URLs.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  import("@sentry/browser")
    .then((Sentry) => {
      Sentry.init({
        dsn,
        environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
        // SDK 11 replaced sendDefaultPii with dataCollection: collect no user fields, cookies, headers, bodies or query params.
        dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
        tracesSampleRate: 0,
        beforeSend(event) {
          if (event.request?.url) event.request.url = event.request.url.split(/[?#]/)[0];
          delete event.user;
          return event;
        },
      });
    })
    .catch((e) => console.error("Error reporting could not start", e));
}
