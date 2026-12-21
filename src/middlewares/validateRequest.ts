import z from "zod";
import { catchAsync } from "../utils/catchAsync";
import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import httpStatus from "http-status";

export const validateRequest = (zodSchema: z.ZodObject) => {
    return catchAsync(async (req: Request, res: Response, next: NextFunction) => {

        const payload = req.body ?? {};

        const result = zodSchema.safeParse(payload);
        if (!result.success) {
           console.log(result.error);
           console.log(result.error.issues);

           throw new AppError(
				result.error.issues[0]?.message ?? "Invalid input provided",
                httpStatus.BAD_REQUEST,
			);

        };

        req.body = result.data;

        next();

    });
};