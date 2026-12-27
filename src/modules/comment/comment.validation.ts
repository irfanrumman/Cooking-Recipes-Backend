import z from "zod";
import { CommentStatus } from "../../../generated/prisma/enums";

const createCommentSchema = z.object({
  postId: z.string().uuid('Invalid post ID'),
  content: z.string().trim().min(1, 'Content is required'),
});

const updateCommentSchema = z.object({
  content: z.string().trim().min(1, 'Content is required').optional(),
  status: z.enum(CommentStatus).optional(),
});


export type CreateCommentPayload = z.infer<typeof createCommentSchema>;
export type UpdateCommentPayload = z.infer<typeof updateCommentSchema>;

export const commentValidation = {
  createCommentSchema,
  updateCommentSchema,
};