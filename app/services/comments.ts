import { pool } from "@/app/lib/db";
import { commentBodySchema } from "@/app/schemas/comment";
import type { Pool } from "pg";

type Database = Pick<Pool, "query" | "connect">;
export type MatchComment = { id: string; body: string; created_at: string; author: string; is_author: boolean };
export class CommentError extends Error {
  constructor(public code: "MATCH_NOT_FOUND" | "MATCH_CANCELLED" | "FORBIDDEN", public status: 403 | 404 | 409) { super(code); }
}

export async function listComments(matchId: number, after: number, viewerId: string | null, db: Database = pool) {
  const match = await db.query("SELECT id FROM matches WHERE id = $1", [matchId]);
  if (!match.rowCount) throw new CommentError("MATCH_NOT_FOUND", 404);
  const result = await db.query<MatchComment>(
    `SELECT c.id, c.body, c.created_at, u.name AS author, (c.user_id = $3) AS is_author
     FROM match_comments c JOIN "user" u ON u.id = c.user_id
     WHERE c.match_id = $1 AND ($2::bigint = 0 OR c.id < $2) ORDER BY c.id DESC LIMIT 51`,
    [matchId, after, viewerId],
  );
  return { comments: result.rows.slice(0, 50), hasMore: result.rows.length > 50 };
}

export async function createComment(matchId: number, userId: string, body: string, db: Database = pool) {
  body = commentBodySchema.parse(body);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const match = await client.query<{ cancelled_at: Date | null }>("SELECT cancelled_at FROM matches WHERE id = $1 FOR UPDATE", [matchId]);
    if (!match.rowCount) throw new CommentError("MATCH_NOT_FOUND", 404);
    if (match.rows[0].cancelled_at) throw new CommentError("MATCH_CANCELLED", 409);
    const result = await client.query<{ id: string }>(
      "INSERT INTO match_comments (match_id, user_id, body) VALUES ($1, $2, $3) RETURNING id", [matchId, userId, body],
    );
    await client.query("COMMIT");
    return result.rows[0].id;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function deleteComment(matchId: number, commentId: number, userId: string, db: Database = pool) {
  const result = await db.query(
    `DELETE FROM match_comments c USING matches m
     WHERE c.match_id = m.id AND c.match_id = $1 AND c.id = $2
       AND (c.user_id = $3 OR m.created_by = $3) RETURNING c.id`,
    [matchId, commentId, userId],
  );
  if (!result.rowCount) throw new CommentError("FORBIDDEN", 403);
}
