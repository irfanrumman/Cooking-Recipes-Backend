import { prisma } from "../../lib/prisma"
import { RequestUser } from "../../middlewares/checkAuth";
import { AppError } from "../../utils/AppError";
import { IModerateCommentPayload, IUpdateCommentPayload } from "./comment.interface";
import httpStatus from "http-status";
import { CreateCommentPayload } from "./comment.validation";




const createComment = async (user: RequestUser, payload: CreateCommentPayload) => {

    const userId = user.userId.trim();
    const {postId, content} = payload;

    const isPostExist = await prisma.post.findUnique({
        where: {
            id: postId
        },
        select: {
            id: true
        }
    })

    if (!isPostExist) {
        throw new AppError("Post not found", httpStatus.NOT_FOUND)
    }

    const comment = await prisma.comment.create({
        data: {
            postId: isPostExist.id,
            commenterId: userId,
            content,
            
        }
    })

    return comment
};



const getCommentByCommenterId = async (commenterId: string) => {

    const comments = await prisma.comment.findMany({
        where: {
            commenterId,
        },
        orderBy: { createdAt: "desc" },
        include: {
            post: {
                select: {
                    id: true,
                    title: true
                }
            }
        }
    });

    if (!comments || comments.length === 0) {
        throw new AppError("No comments found for the given commenter ID", httpStatus.NOT_FOUND);
    };
    
    return comments
}

const getCommentByCommentId = async (postId : string) => {
    const comment = await prisma.comment.findMany({
        where: {
            postId
        }
    })
    return comment
}

const updateComment = async (commentId: string, data: IUpdateCommentPayload, authorId: string) => {
    const commentData = await prisma.comment.findUniqueOrThrow({
        where: {
            id: commentId,
            authorId
        },
        select: {
            id: true
        }
    })

    // if (!commentData) {
    //     throw new Error("Your provided input is invalid!")
    // }

    const comment =await prisma.comment.update({
        where: {
            id: commentId,
            authorId
        },
        data
    })

    return comment
}

const deleteComment = async (commentId: string, authorId: string) => {
    const commentData = await prisma.comment.findUniqueOrThrow({
        where: {
            id: commentId,
            authorId
        },
        select: {
            id: true
        }
    })

    // if (!commentData) {
    //     throw new Error("Your provided input is invalid!")
    // }

    const comment = await prisma.comment.delete({
        where: {
            id: commentData.id
        }
    });

    return comment;
}

const moderateComment = async (id: string, data: IModerateCommentPayload) => {
    const commentData = await prisma.comment.findUniqueOrThrow({
        where: {
            id
        },
        select: {
            id: true,
            status: true
        }
    });

    if (commentData.status === data.status) {
        throw new Error(`Your provided status (${data.status}) is already up to date.`)
    }

    const comment = await prisma.comment.update({
        where: {
            id
        },
        data
    });

    return comment;
}

export const commentService = {
    createComment,
    getCommentByCommenterId,
    getCommentByCommentId,
    updateComment,
    deleteComment,
    moderateComment
}