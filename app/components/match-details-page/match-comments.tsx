"use client";

import RequireAuthModal from "@/app/components/modals/require-auth-modal/require-auth-modal";
import { authClient } from "@/app/lib/auth-client";
import type { MatchComment } from "@/app/services/comments";
import { readApiErrorCodeFromResponse } from "@/app/utils/api-error";
import { Alert, Box, Button, Card, CircularProgress, Stack, TextField, Typography } from "@mui/material";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

export default function MatchComments({ matchId, isOrganizer, cancelled }: { matchId: string; isOrganizer: boolean; cancelled: boolean }) {
  const t = useTranslations("App.MatchComments");
  const errors = useTranslations("ApiErrors");
  const locale = useLocale();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [comments, setComments] = useState<MatchComment[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [body, setBody] = useState("");
  const [showAuth, setShowAuth] = useState(false);

  const load = useCallback(async (after?: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ match_id: matchId });
      if (after) params.set("after", after);
      const response = await fetch(`/api/comments?${params}`);
      if (!response.ok) throw new Error(await readApiErrorCodeFromResponse(response));
      const result: { comments: MatchComment[]; hasMore: boolean } = await response.json();
      setComments((previous) => after ? [...previous, ...result.comments] : result.comments);
      setHasMore(result.hasMore);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "INTERNAL_ERROR";
      setError(errors(code as Parameters<typeof errors>[0]));
    } finally { setLoading(false); }
  }, [matchId, errors]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) return load(); });
    return () => { active = false; };
  }, [load, session?.user.id]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim() || body.trim().length > 1000 || busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ match_id: matchId, body }) });
      if (!response.ok) throw new Error(await readApiErrorCodeFromResponse(response));
      setBody("");
      await load();
    } catch (reason) {
      setError(errors((reason instanceof Error ? reason.message : "INTERNAL_ERROR") as Parameters<typeof errors>[0]));
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    if (busy || !window.confirm(t("confirm_delete"))) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/comments", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ match_id: matchId, comment_id: id }) });
      if (!response.ok) throw new Error(await readApiErrorCodeFromResponse(response));
      setComments((previous) => previous.filter((comment) => comment.id !== id));
    } catch (reason) {
      setError(errors((reason instanceof Error ? reason.message : "INTERNAL_ERROR") as Parameters<typeof errors>[0]));
    } finally { setBusy(false); }
  }

  return (
    <Card component="section" aria-labelledby="match-comments-title" variant="outlined" sx={{ borderRadius: 6, p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Typography id="match-comments-title" component="h2" variant="h6" sx={{ fontWeight: 800 }}>{t("title")}</Typography>
        <Typography color="text.secondary" variant="body2">{t("public_notice")}</Typography>
        {cancelled ? <Typography color="text.secondary">{t("cancelled")}</Typography> : sessionPending ? <CircularProgress size={24} aria-label={t("loading")} /> : session ? (
          <Box component="form" onSubmit={send}>
            <Stack spacing={1}>
              <TextField label={t("label")} multiline minRows={2} value={body} onChange={(event) => setBody(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 1000 } }} helperText={t("characters", { count: body.length })} fullWidth />
              <Button type="submit" variant="contained" disabled={busy || !body.trim()} sx={{ alignSelf: "flex-start" }}>{busy ? t("sending") : t("send")}</Button>
            </Stack>
          </Box>
        ) : <><Button onClick={() => setShowAuth(true)} variant="outlined" sx={{ alignSelf: "flex-start" }}>{t("sign_in")}</Button>
          {showAuth && <RequireAuthModal open={showAuth} setOpen={setShowAuth} />}</>}
        {error && <Alert severity="error" action={<Button color="inherit" onClick={() => void load()}>{t("retry")}</Button>}>{error}</Alert>}
        {loading && <CircularProgress size={24} aria-label={t("loading")} />}
        {!loading && !error && !comments.length && <Typography color="text.secondary">{t("empty")}</Typography>}
        <Stack component="ul" spacing={1.5} sx={{ listStyle: "none", m: 0, p: 0 }} aria-live="polite">
          {comments.map((comment) => <Box component="li" key={comment.id} sx={{ borderTop: 1, borderColor: "divider", pt: 1.5 }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{comment.author}</Typography>
              <Typography component="time" dateTime={comment.created_at} variant="caption" color="text.secondary">{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Lisbon" }).format(new Date(comment.created_at))}</Typography>
            </Stack>
            <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", mt: 0.5 }}>{comment.body}</Typography>
            {(comment.is_author || isOrganizer) && <Button size="small" disabled={busy} onClick={() => void remove(comment.id)} aria-label={t("delete_by", { name: comment.author })}>{t("delete")}</Button>}
          </Box>)}
        </Stack>
        {hasMore && <Button disabled={loading} onClick={() => void load(comments.at(-1)?.id)} sx={{ alignSelf: "flex-start" }}>{t("more")}</Button>}
      </Stack>
    </Card>
  );
}
