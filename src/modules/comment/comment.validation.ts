import z from "zod";

const createCommentSchema = z.object({
  postId: z.string().uuid('Invalid post ID'),
  content: z.string().trim().min(1, 'Content is required'),
});



export type CreateCommentPayload = z.infer<typeof createCommentSchema>;

export const commentValidation = {
  createCommentSchema,
};