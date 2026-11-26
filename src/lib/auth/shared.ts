const fallbackSecret = "ourquiz-cbt-adaptive-secret-2026";

export function getAuthSecret() {
  const configuredSecret = process.env.AUTH_SECRET?.trim();
  return new TextEncoder().encode(configuredSecret || fallbackSecret);
}
