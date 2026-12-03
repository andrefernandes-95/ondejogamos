import { z } from "zod";

export const commentBodySchema = z.string().trim().min(1).max(1000).refine((value) => !value.includes("\0"));
