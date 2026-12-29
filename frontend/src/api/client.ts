
const BASE_URL = "/api";

async function handleResponse<T>(r: Response): Promise<T> {
  if (!r.ok) {
    let message = `API Error: ${r.status}`;

    try {
      const data = await r.json();
      message = data.detail || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return r.json();
}

export async function api<T>(
  path: string,
  role: string,
  branchId: number
): Promise<T> {
  const r = await fetch(BASE_URL + path, {
    headers: {
      "X-Dev-Role": role,
      "X-Dev-Branch": String(branchId)
    }
  });

  return handleResponse<T>(r);
}

export async function apiPost<T>(
  path: string,
  role: string,
  branchId: number,
  data: unknown
): Promise<T> {
  const r = await fetch(BASE_URL + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Dev-Role": role,
      "X-Dev-Branch": String(branchId)
    },
    body: JSON.stringify(data)
  });

  return handleResponse<T>(r);
}

export async function apiPatch<T>(
  path: string,
  role: string,
  branchId: number,
  data: unknown
): Promise<T> {
  const r = await fetch(BASE_URL + path, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "X-Dev-Role": role,
      "X-Dev-Branch": String(branchId)
    },
    body: JSON.stringify(data)
  });

  return handleResponse<T>(r);
}
