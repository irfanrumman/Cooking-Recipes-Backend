import { NextFunction, Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { Role } from "../../generated/prisma/enums";
import config from "../config";
import { prisma } from "../lib/prisma";
import { catchAsync } from "../utils/catchAsync";
import { jwtUtils } from "../utils/jwt";
import { AppError } from "../utils/AppError";
import httpStatus from "http-status";

export interface RequestUser {
    email: string;
    name: string;
    userId: string;
    role: Role;
}
declare global {
    namespace Express {
        interface Request {
            user?: RequestUser;
        }
    }
}

// auth(Role.ADMIN, Role.USER, Role.Author)
// auth() => ...requiredRoles => [Role.ADMIN, Role.USER, Role.AUTHOR]
export const auth = (...requiredRoles : Role[]) => {
    return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const token = req.cookies.accessToken ?
            req.cookies.accessToken 
            :
            req.headers.authorization?.startsWith("Bearer ") ? 
            req.headers.authorization?.split(" ")[1] 
            : req.headers.authorization;

        if(!token){
            throw new AppError("Unauthorized. Please log in to access this resource.", httpStatus.UNAUTHORIZED);
        }

        const verifiedToken = jwtUtils.verifyToken(token, config.jwt_access_secret);

        if (!verifiedToken.success) {
            throw new AppError(verifiedToken.error, httpStatus.UNAUTHORIZED);
        }

        const { email, name, userId, role } = verifiedToken.data as JwtPayload;

        if(requiredRoles.length && !requiredRoles.includes(role)){
            throw new AppError("Forbidden. You do not have permission to access this resource.", httpStatus.FORBIDDEN);
        }

        const user = await prisma.user.findUnique({
            where: {
                id: userId,
                email,
                name,
                role
            }
        });

        if(!user){
            throw new AppError("User not found. Please log in to access this resource.", httpStatus.UNAUTHORIZED);
        }

        if(user.activeStatus === "BLOCKED"){
            throw new AppError("Your account has been blocked. Please contact support.", httpStatus.FORBIDDEN);
        }

        req.user = {
            email: user.email,
            name: user.name,
            userId: user.id,
            role: user.role
        }

        next();
        
    }
)
};
