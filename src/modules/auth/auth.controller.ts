import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { authService } from "./auth.service";


const registerUser = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
  await authService.registerUser(payload);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: "Send OTP to verify your email address",
      data: null,
    });
  });

  const verifyUserEmail = catchAsync(async (req: Request, res: Response) => {

    const payload = req.body;
    const user = await authService.verifyUserEmail(payload);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "User Email Verified Successfully",
      data: { user },
    });
  });



const loginUser = catchAsync(async (req : Request, res : Response) => {
    const payload = req.body;

    const {accessToken, refreshToken} = await authService.loginUser(payload);

    res.cookie("accessToken", accessToken, {
        httpOnly : true,
        secure : false,
        sameSite : "none",
        maxAge : 1000 * 60 * 60 * 24 // 24 hour or 1 day
    })

    res.cookie("refreshToken", refreshToken, {
        httpOnly : true,
        secure : false,
        sameSite : "none",
        maxAge : 1000 * 60 * 60 * 24 * 7 // 7 day
    })

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "User logged in successfully",
        data: { accessToken, refreshToken }
    });
});

const getMe = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
  const result = await authService.getMe(payload);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "User fetched successfully",
      data: result,
    });
  });

const refreshToken = catchAsync(async (req : Request, res : Response) => {
    const refreshToken = req.cookies.refreshToken;

    const {accessToken} = await authService.refreshToken(refreshToken);

    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: false,
        sameSite: "none",
        maxAge: 1000 * 60 * 60 * 24 // 24 hour or 1 day
    })

    sendResponse(res, {
        success : true,
        statusCode : httpStatus.OK,
        message : "Token Refreshed Successfully",
        data : {
            accessToken
        }
    })
});

 const forgotPassword = catchAsync(async (req: Request, res: Response) => {

    const payload = req.body;
    await authService.forgotPassword(payload);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Password reset otp sent to your email address",
      data: null,
    });
  });


   const resetPassword = catchAsync(async (req: Request, res: Response) => {

    const payload = req.body;
    await authService.resetPassword(payload);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Password reset successfully",
      data: null,
    });
  });


  const changePassword = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const user = req.user!;
    await authService.changePassword(payload, user);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Password changed successfully",
      data: null,
    });
  });


  const logoutUser = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refreshToken;
    

    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: false,
      sameSite: "none",
      path: "/",
    });
    
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: false,
      sameSite: "none",
      path: "/",
    });

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "User logged out successfully",
      data: null,
    });
  });

export const authController = {
    registerUser,
    verifyUserEmail,
    loginUser,
    getMe,
    refreshToken,
    forgotPassword,
    resetPassword,
    changePassword,
    logoutUser
}