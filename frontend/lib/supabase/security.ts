type Environment = Record<string, string | undefined>;

const publicSupabaseVariables = new Set([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
]);

export function validateSupabaseProjectUrl(
  value: string | undefined,
  nodeEnvironment: string | undefined,
): string {
  if (!value?.trim()) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be configured.");
  }

  let projectUrl: URL;
  try {
    projectUrl = new URL(value.trim());
  } catch {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a valid absolute URL.");
  }

  if (
    projectUrl.username ||
    projectUrl.password ||
    projectUrl.pathname !== "/" ||
    projectUrl.search ||
    projectUrl.hash
  ) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL must be a project origin without credentials, path, query, or fragment.",
    );
  }

  if (projectUrl.protocol === "https:") {
    return projectUrl.origin;
  }

  const isLocalHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(
    projectUrl.hostname,
  );
  if (
    projectUrl.protocol === "http:" &&
    nodeEnvironment !== "production" &&
    isLocalHost
  ) {
    return projectUrl.origin;
  }

  throw new Error(
    "Supabase URLs must use HTTPS. HTTP is allowed only for localhost during development.",
  );
}

export function validateAppUrl(
  value: string | undefined,
  nodeEnvironment: string | undefined,
): string {
  if (!value?.trim()) {
    if (nodeEnvironment === "production") {
      throw new Error(
        "NEXT_PUBLIC_APP_URL must be set to the deployed app origin in production.",
      );
    }

    return "http://localhost:3000";
  }

  let appUrl: URL;
  try {
    appUrl = new URL(value.trim());
  } catch {
    throw new Error("NEXT_PUBLIC_APP_URL must be a valid absolute URL.");
  }

  if (
    appUrl.username ||
    appUrl.password ||
    appUrl.pathname !== "/" ||
    appUrl.search ||
    appUrl.hash
  ) {
    throw new Error(
      "NEXT_PUBLIC_APP_URL must be an origin without credentials, path, query, or fragment.",
    );
  }

  if (appUrl.protocol === "https:") {
    return appUrl.origin;
  }

  const isLocalHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(
    appUrl.hostname,
  );
  if (appUrl.protocol === "http:" && nodeEnvironment !== "production" && isLocalHost) {
    return appUrl.origin;
  }

  throw new Error(
    "NEXT_PUBLIC_APP_URL must use HTTPS. HTTP is allowed only for localhost during development.",
  );
}

export function validatePublishableKey(key: string | undefined): string {
  if (!key?.startsWith("sb_publishable_") || key.length <= 15) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable key. Never use a service-role or secret key.",
    );
  }

  return key;
}

export function validatePublicSupabaseEnvironment(
  environment: Environment,
): { url: string; key: string } {
  const unexpectedVariables = Object.entries(environment)
    .filter(
      ([name, value]) =>
        name.startsWith("NEXT_PUBLIC_SUPABASE_") &&
        !publicSupabaseVariables.has(name) &&
        Boolean(value?.trim()),
    )
    .map(([name]) => name);

  if (unexpectedVariables.length > 0) {
    throw new Error(
      `Remove unsupported NEXT_PUBLIC Supabase variables: ${unexpectedVariables.join(", ")}.`,
    );
  }

  return {
    url: validateSupabaseProjectUrl(
      environment.NEXT_PUBLIC_SUPABASE_URL,
      environment.NODE_ENV,
    ),
    key: validatePublishableKey(
      environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}
