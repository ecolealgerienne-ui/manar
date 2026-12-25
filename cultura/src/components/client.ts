export async function api<T>(url: string, method: "GET" | "POST" | "PUT", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Connexion au serveur impossible.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error ?? "Une erreur est survenue.");
  return data as T;
}
