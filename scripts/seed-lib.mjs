import { createHash, randomBytes } from "node:crypto";

export const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const secret = (bytes) => randomBytes(bytes).toString("base64url");

/** Creates the two people. Returns their plaintext tokens, which are never stored. */
export async function seed(client, names) {
  if (names.length !== 2 || names.some((n) => !n?.trim())) {
    throw new Error('Give two names: npm run seed -- "Name one" "Name two"');
  }
  await client.query("begin");
  try {
    await client.query("lock table public.people in exclusive mode");
    const { rowCount } = await client.query("select 1 from public.people limit 1");
    if (rowCount) throw new Error("People already exist, so nothing was changed.");

    const people = [];
    for (const name of names) {
      const person = { name: name.trim(), token: secret(32), topic: `bee-${secret(18)}` };
      await client.query(
        "insert into public.people (name, token_hash, ntfy_topic) values ($1, $2, $3)",
        [person.name, hashToken(person.token), person.topic],
      );
      people.push(person);
    }
    await client.query("commit");
    return people;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}
