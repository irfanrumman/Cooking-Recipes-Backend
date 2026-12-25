import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { commentService } from "./comment.service";



const createComment = catchAsync(async (req : Request, res : Response) => {

    const user = req.user!;
    const payload = req.body.trim();

    const result = await commentService.createComment(user, payload);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.CREATED,
        message: "Comment created successfully",
        data: result
    })
});


const getCommentByCommenterId = catchAsync(async (req : Request, res : Response) => {
    const { commenterId } = req.params
    const result = await commentService.getCommentByCommenterId(commenterId as string);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Comments retrieved successfully",
        data: result
    })
});


const getCommentByPostId = catchAsync(async (req : Request, res : Response) => {
    const { postId } = req.params
    const result = await commentService.getCommentByCommentId(postId as string)
    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Comment retrieved successfully",
        data: result
    })
})

const updateComment = catchAsync(async (req : Request, res : Response) => {
    const user = req.user;
    const { commentId } = req.params;
    const authorId = user?.userId as string;
    const payload = req.body;
    const result = await commentService.updateComment(commentId as string, payload, authorId)
    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Comment updated successfully",
        data: result
    })
})

const deleteComment = catchAsync(async (req : Request, res : Response) => {
    const user = req.user;
    const { commentId } = req.params;
    const authorId = user?.userId as string;
    const result = await commentService.deleteComment(commentId as string, authorId)
    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Comment deleted successfully",
        data: result
    })
})

const moderateComment = catchAsync(async (req : Request, res : Response) => {
    const { commentId } = req.params;
    const payload = req.body;
    const result = await commentService.moderateComment(commentId as string, payload);
    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Comment moderated successfully",
        data: result
    });
})

export const commentController = {
    createComment,
    getCommentByCommenterId,
    // getCommentByPostId,
    updateComment,
    deleteComment,
    moderateComment
}