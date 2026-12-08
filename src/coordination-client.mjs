export function createTeamRepository(base = new URL("api/coordination/", window.location.href)) {
  let csrf = null;
  async function request(path, input) {
    let response;
    try {
      response = await fetch(new URL(path, base), { method: input === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store",
        headers: input === undefined ? {} : { "Content-Type": "application/json", "X-CSRF-Token": csrf ?? "" },
        body: input === undefined ? undefined : JSON.stringify(input), signal: AbortSignal.timeout(12000) });
    } catch {
      throw new Error(input === undefined ? "Cannot reach the team server. Check the connection, then refresh." : "The server did not confirm this change. Refresh before trying again; it may have been saved.");
    }
    if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("This address serves the standalone app. Start the optional team server to use shared coordination.");
    const value = await response.json();
    if (!response.ok) { const error = new Error(value.error ?? "The request could not be completed."); error.status = response.status; throw error; }
    if (Object.hasOwn(value, "csrf")) csrf = value.csrf;
    return value;
  }
  return { request, forget: () => { csrf = null; } };
}
