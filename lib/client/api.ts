"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export const useToken = () => useParams<{ token: string }>().token;

export async function api<T>(token: string, path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export function useApi<T>(token: string, path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api<T>(token, path).then(setData, (e) => setError(e.message));
  }, [token, path]);
  useEffect(load, [load]);
  return { data, error, load };
}

export type Buzz = { body: string | null; remaining: number; is_new: boolean };
export type HiveData = { me: Person; partner: Person; remaining: number };
type Person = { name: string; week: number; total: number };
