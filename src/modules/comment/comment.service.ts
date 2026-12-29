import { prisma } from "../../lib/prisma"
import { RequestUser } from "../../middlewares/checkAuth";
import { AppError } from "../../utils/AppError";
import { IModerateCommentPayload, IUpdateCommentPayload } from "./comment.interface";
import httpStatus from "http-status";
import { CreateCommentPayload } from "./comment.validation";
import { CommentStatus, Role } from "../../../generated/prisma/enums";
import { differenceInMinutes } from "date-fns";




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

// const getCommentByCommentId = async (postId : string) => {
//     const comment = await prisma.comment.findMany({
//         where: {
//             postId
//         }
//     })
//     return comment
// }

const updateComment = async (commentId: string, data:   IUpdateCommentPayload, user: RequestUser) => {

     const { content, status } = data;
     const { userId, role } = user;

    if (content === undefined && status === undefined) {
        throw new AppError("No data provided for update", httpStatus.BAD_REQUEST);
    };

    const commentData = await prisma.comment.findUnique({
        where: {
            id: commentId,
        },
        select: {
            id: true,
            commenterId: true,
            content: true,
            status: true
        }
    });

    if (!commentData) {
        throw new AppError("Your provided input is invalid!", httpStatus.BAD_REQUEST)
    };


    if(userId !== commentData.commenterId && role !== Role.ADMIN) {
       throw new AppError("You are not authorized to update this comment", httpStatus.FORBIDDEN);
    };

    if (status !== undefined && role !== Role.ADMIN) {
        throw new AppError( "Only admin can update comment status",httpStatus.FORBIDDEN
      );
    };

    
    const updateData: IUpdateCommentPayload = {};

    if (role === Role.ADMIN) {

        const comment = await prisma.comment.update({
        where: {
            id: commentData.id
        },
        data: {
            ...(content !== undefined && { content }),
            ...(status !== undefined && { status })
        }
    });

    updateData.content = comment.content;
    updateData.status = comment.status;

    } else if ( content !== undefined && commentData.status !== CommentStatus.REJECTED ) {

        const updatedContent = await prisma.comment.update({
            where: {
                id: commentData.id
            },
            data: {
                ...(content !== undefined && { content })
            }
        });
        updateData.content = updatedContent.content;
    } else {
        throw new AppError("Rejected comments cannot be updated", httpStatus.FORBIDDEN);
    };
    
    return updateData;
};

const deleteComment = async (commentId: string, user: RequestUser) => {
    const { userId, role } = user;
    const commentIdTrimmed = commentId.trim();

    if (role !== Role.ADMIN && role !== Role.USER) {
        throw new AppError("You are not authorized to delete this comment", httpStatus.FORBIDDEN);
    };

    if (commentIdTrimmed.length === 0) {
        throw new AppError("Comment ID cannot be empty", httpStatus.BAD_REQUEST);
    };
    
    const commentData = await prisma.comment.findUnique({
        where: {
            id: commentIdTrimmed,
        },
        select: {
            id: true,
            commenterId: true,
            status: true,
            createdAt: true
        }
    });

    if (!commentData) {
        throw new AppError("Comment not found or you are not authorized to delete this comment", httpStatus.NOT_FOUND);
    };

    if ( (commentData.status === CommentStatus.REJECTED) && (role !== Role.ADMIN) ) {
        throw new AppError("Rejected comments cannot be deleted", httpStatus.FORBIDDEN);
    };

    if (userId !== commentData.commenterId && role !== Role.ADMIN) {
        throw new AppError("You are not authorized to delete this comment", httpStatus.FORBIDDEN);
    };

    const minutesDifference = differenceInMinutes( new Date(),commentData.createdAt);

    if (minutesDifference > 30 && role !== Role.ADMIN) {
        throw new AppError("You can only delete your comment within 30 minutes of posting", httpStatus.FORBIDDEN);
    };

    const comment = await prisma.comment.delete({
        where: {
            id: commentData.id
        }
    });


    /*
    
    import { differenceInMilliseconds } from "date-fns";

     const deleteComment = async (commentId: string, user: RequestUser) => {
     const { userId, role } = user;

     const commentIdTrimmed = commentId.trim();

     if (role !== Role.ADMIN && role !== Role.USER) {
        throw new AppError(
            "You are not authorized to delete this comment",
            httpStatus.FORBIDDEN
        );
     }

     if (!commentIdTrimmed) {
        throw new AppError(
            "Comment ID cannot be empty",
            httpStatus.BAD_REQUEST
        );
     }

     const commentData = await prisma.comment.findUnique({
        where: {
            id: commentIdTrimmed,
        },
        select: {
            id: true,
            commenterId: true,
            status: true,
            createdAt: true,
        },
     });

     if (!commentData) {
        throw new AppError(
            "Comment not found",
            httpStatus.NOT_FOUND
        );
     }

     // Admin can delete any comment
     if (role !== Role.ADMIN) {

        // Only the comment owner can delete
        if (userId !== commentData.commenterId) {
            throw new AppError(
                "You are not authorized to delete this comment",
                httpStatus.FORBIDDEN
            );
        }

        // Rejected comments cannot be deleted by users
        if (commentData.status === CommentStatus.REJECTED) {
            throw new AppError(
                "Rejected comments cannot be deleted",
                httpStatus.FORBIDDEN
            );
        }

        // Check 30-minute deletion window
        const now = new Date();

        const elapsedTime = differenceInMilliseconds(
            now,
            commentData.createdAt
        );

        const thirtyMinutes = 30 * 60 * 1000;

        if (elapsedTime < 0 || elapsedTime > thirtyMinutes) {
            throw new AppError(
                "You can only delete your comment within 30 minutes of posting",
                httpStatus.FORBIDDEN
            );
        }
     }

     // Atomic conditional deletion
     const deleteResult = await prisma.comment.deleteMany({
        where: role === Role.ADMIN
            ? {
                id: commentData.id,
            }
            : {
                id: commentData.id,
                commenterId: userId,
                status: {
                    not: CommentStatus.REJECTED,
                },
                createdAt: {
                    gte: subMinutes(new Date(), 30),
                    lte: new Date(),
                },
            },
     });

     if (deleteResult.count === 0) {
        throw new AppError(
            "Comment could not be deleted. Please try again.",
            httpStatus.CONFLICT
        );
     }

     return {
        message: "Comment deleted successfully",
     };
     };

    */
    
};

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
    // getCommentByCommentId,
    updateComment,
    deleteComment,
    moderateComment
}