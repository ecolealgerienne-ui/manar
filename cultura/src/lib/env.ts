const int = (name: string, fallback: number) => {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const env = {
  get model() {
    return process.env.CULTURA_MODEL || "claude-opus-5-6";
  },
  get aiConfigured() {
    return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  },
  get quotaAnonymous() {
    return int("QUOTA_ANONYMOUS_PER_DAY", 3);
  },
  get quotaUser() {
    return int("QUOTA_USER_PER_DAY", 15);
  },
  get quotaGlobal() {
    return int("QUOTA_GLOBAL_PER_DAY", 200);
  },
  get trustProxy() {
    return process.env.TRUST_PROXY === "1";
  },
  get cookieSecure() {
    return process.env.COOKIE_SECURE !== "0" && process.env.NODE_ENV === "production";
  },
};
