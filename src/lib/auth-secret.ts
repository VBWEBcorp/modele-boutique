/**
 * Secret de signature des sessions, partagé par Auth.js et le proxy.
 * AUTH_SECRET (nom Auth.js v5) ou NEXTAUTH_SECRET (ancien nom). En
 * développement seulement, un secret de repli évite de bloquer `npm run dev`.
 */
export function authSecret(): string | undefined {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV !== "production" ? "dev-only-insecure-secret-replace-in-prod" : undefined)
  );
}
