import { CommentStatus } from "../../../generated/prisma/enums";

export interface IUpdateCommentPayload { 
    content ?: string, 
    status ?: CommentStatus 
}

export interface IModerateCommentPayload {
    status: CommentStatus
}