import type { ClientBase } from "pg";
export function hashToken(token: string): string;
export function seed(client: ClientBase, names: string[]): Promise<{ name: string; token: string; topic: string }[]>;
