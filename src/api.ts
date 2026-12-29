import { auth } from "./firebase";
async function request<T>(path: string, body?: unknown): Promise<T> {
  const token = await auth?.currentUser?.getIdToken();
  const response = await fetch("/api/" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      result.error ||
        "Server unavailable. Check that npm run dev is still running.",
    );
  return result as T;
}
export { request };
