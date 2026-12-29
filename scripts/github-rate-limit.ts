/** Whether a 403 or 429 means "slow down" rather than "not this repo". The headers aren't always there. */
export async function isRateLimited(res: Response): Promise<boolean> {
  if (res.headers.get("x-ratelimit-remaining") === "0" || res.headers.get("retry-after")) return true;
  return /rate limit/i.test(await res.text());
}
