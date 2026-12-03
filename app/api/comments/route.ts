import auth from "@/app/lib/auth";
import { commentBodySchema } from "@/app/schemas/comment";
import { CommentError, createComment, deleteComment, listComments } from "@/app/services/comments";
import { apiError } from "@/app/utils/api-error";
import { parseAttendanceMatchId } from "@/app/utils/attendance-match-id";

function handleError(error: unknown, fallback: "COMMENT_READ_FAILED" | "COMMENT_WRITE_FAILED") {
  if (error instanceof CommentError) return apiError(error.code, error.status);
  console.error("Comment request failed", error);
  return apiError(fallback, 500);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const matchId = parseAttendanceMatchId(url.searchParams.get("match_id"));
  const cursor = url.searchParams.get("after");
  const after = cursor === null ? 0 : parseAttendanceMatchId(cursor);
  if (matchId === null || after === null) return apiError("INVALID_QUERY", 400);
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    return Response.json(await listComments(matchId, after, session?.user.id ?? null));
  } catch (error) { return handleError(error, "COMMENT_READ_FAILED"); }
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return apiError("AUTHENTICATION_REQUIRED", 401);
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || !("match_id" in input) || !("body" in input)) return apiError("INVALID_FORM", 400);
  const matchId = parseAttendanceMatchId(input.match_id);
  const body = commentBodySchema.safeParse(input.body);
  if (matchId === null || !body.success) return apiError("INVALID_COMMENT_DATA", 400);
  try {
    const id = await createComment(matchId, session.user.id, body.data);
    return Response.json({ id }, { status: 201 });
  } catch (error) { return handleError(error, "COMMENT_WRITE_FAILED"); }
}

export async function DELETE(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return apiError("AUTHENTICATION_REQUIRED", 401);
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || !("match_id" in input) || !("comment_id" in input)) return apiError("INVALID_FORM", 400);
  const matchId = parseAttendanceMatchId(input.match_id);
  const commentId = parseAttendanceMatchId(input.comment_id);
  if (matchId === null || commentId === null) return apiError("INVALID_COMMENT_DATA", 400);
  try {
    await deleteComment(matchId, commentId, session.user.id);
    return new Response(null, { status: 204 });
  } catch (error) { return handleError(error, "COMMENT_WRITE_FAILED"); }
}
