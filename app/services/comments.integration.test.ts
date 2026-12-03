import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { CommentError, createComment, deleteComment, listComments } from "./comments";

const databaseUrl = process.env.ATTENDANCE_TEST_DATABASE_URL;
test("comments respect match boundaries, permissions, cancellation and pagination", { skip: !databaseUrl }, async () => {
  const url = new URL(databaseUrl!);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || !["/ondejogamos_ci", "/ondejogamos_test"].includes(url.pathname)) {
    throw new Error("Comment integration tests require a disposable localhost database");
  }
  const db = new Pool({ connectionString: databaseUrl });
  const suffix = randomUUID();
  const host = `host-${suffix}`, author = `author-${suffix}`, other = `other-${suffix}`;
  const area = `test-${suffix}`;
  let pitchId: string | undefined;
  const matchIds: string[] = [];
  try {
    for (const id of [host, author, other]) {
      await db.query('INSERT INTO "user" (id, name, email, "emailVerified") VALUES ($1, $1, $2, true)', [id, `${id}@example.invalid`]);
    }
    await db.query("INSERT INTO locations (area, municipality) VALUES ($1, $1)", [area]);
    pitchId = (await db.query("INSERT INTO pitches (area, municipality, name) VALUES ($1, $1, 'test') RETURNING id", [area])).rows[0].id;
    for (let i = 0; i < 2; i++) {
      const match = await db.query("INSERT INTO matches (created_by, pitch_id, starts_at, format) VALUES ($1, $2, now() + interval '1 day', '5x5') RETURNING id", [host, pitchId]);
      matchIds.push(match.rows[0].id);
    }
    const [match, otherMatch] = matchIds.map(Number);
    const first = await createComment(match, author, " hello ", db);
    await createComment(otherMatch, author, "other game", db);
    const visible = await listComments(match, 0, author, db);
    assert.equal(visible.comments.length, 1);
    assert.equal(visible.comments[0].body, "hello");
    assert.equal(visible.comments[0].is_author, true);
    await assert.rejects(() => deleteComment(match, Number(first), other, db), (error) => error instanceof CommentError && error.status === 403);
    await assert.rejects(() => deleteComment(otherMatch, Number(first), host, db), (error) => error instanceof CommentError && error.status === 403);
    assert.equal((await listComments(match, 0, null, db)).comments.length, 1);
    await deleteComment(match, Number(first), host, db);
    assert.equal((await listComments(match, 0, null, db)).comments.length, 0);
    await assert.rejects(() => createComment(match, author, " ", db));
    for (let i = 0; i < 51; i++) await createComment(match, author, `message ${i}`, db);
    const page = await listComments(match, 0, author, db);
    assert.equal(page.comments.length, 50);
    assert.equal(page.hasMore, true);
    const older = await listComments(match, Number(page.comments.at(-1)!.id), author, db);
    assert.equal(older.comments.length, 1);
    assert.equal(older.hasMore, false);
    await deleteComment(match, Number(older.comments[0].id), author, db);
    await db.query("UPDATE matches SET cancelled_at = now() WHERE id = $1", [match]);
    await assert.rejects(() => createComment(match, author, "late", db), (error) => error instanceof CommentError && error.code === "MATCH_CANCELLED");
    assert.equal((await listComments(match, 0, null, db)).comments.length, 50);
    await assert.rejects(() => createComment(2147483647, author, "missing", db), (error) => error instanceof CommentError && error.code === "MATCH_NOT_FOUND");
  } finally {
    if (matchIds.length) await db.query("DELETE FROM matches WHERE id = ANY($1::bigint[])", [matchIds]);
    if (pitchId) await db.query("DELETE FROM pitches WHERE id = $1", [pitchId]);
    await db.query("DELETE FROM locations WHERE area = $1", [area]);
    await db.query('DELETE FROM "user" WHERE id = ANY($1::text[])', [[host, author, other]]);
    await db.end();
  }
});
