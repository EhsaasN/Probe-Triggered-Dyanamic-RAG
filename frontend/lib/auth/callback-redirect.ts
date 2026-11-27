export function getAuthCallbackRedirectUrl(
  appUrl: string,
  outcome: "success" | "failure",
): URL {
  const trustedAppUrl = new URL(appUrl);
  if (
    !["https:", "http:"].includes(trustedAppUrl.protocol) ||
    trustedAppUrl.pathname !== "/" ||
    trustedAppUrl.search ||
    trustedAppUrl.hash ||
    trustedAppUrl.username ||
    trustedAppUrl.password
  ) {
    throw new Error("The callback destination must be a configured app origin.");
  }

  if (outcome === "success") {
    return new URL("/chat", trustedAppUrl.origin);
  }

  if (outcome !== "failure") {
    throw new Error("Unsupported callback outcome.");
  }

  const failureUrl = new URL("/login", trustedAppUrl.origin);
  failureUrl.searchParams.set("error", "email-confirmation");
  return failureUrl;
}
