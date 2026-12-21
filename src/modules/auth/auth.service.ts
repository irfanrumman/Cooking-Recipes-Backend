import bcrypt from "bcryptjs";
import crypto from "crypto";
import ejs from "ejs";
import { JwtPayload, SignOptions } from "jsonwebtoken";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { jwtUtils } from "../../utils/jwt";
import {
  IChangePasswordPayload,
  IForgotPasswordPayload,
  ILoginUser,
  IRequestUser,
  IResetPasswordPayload,
  IVerifyEmailPayload,
} from "./auth.interface";
import { RegisterUser } from "./auth.validation";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError";
import { redisClient } from "../../lib/redis";
import path from "path";
import { transporter } from "../../lib/nodemailer";
import { ActiveStatus, Role } from "../../../generated/prisma/enums";
import { RequestUser } from "../../middlewares/checkAuth";

const registerUser = async (payload: RegisterUser) => {
  const { name, email, password, role } = payload;

  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (isUserExist) {
    throw new AppError("User already exists", httpStatus.CONFLICT);
  }

  const hashedPassword = await bcrypt.hash(
    password,
    Number(config.bcrypt_salt_rounds),
  );

  const expirationSeconds = 5 * 60;

  const otpKey = `user-registration-otp:${email}`;
  const otpValue = crypto.randomInt(100000, 1000000).toString();

  await redisClient.set(otpKey, otpValue, {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const userRegistrationKey = `user-registration-data:${email}`;

  const redisUserDataPayload = {
    name,
    email,
    password: hashedPassword,
    role,
  };

  await redisClient.set(
    userRegistrationKey,
    JSON.stringify(redisUserDataPayload),
    {
      expiration: {
        type: "EX",
        value: expirationSeconds,
      },
    },
  );

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/registration-user-otp.ejs",
  );

  const templateData = {
    name,
    email,
    otp: otpValue,
    expirationMinutes: expirationSeconds / 60,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await transporter.sendMail({
    from: {
      name: "Cooking Recipes",
      address: config.email_sender,
    },
    to: email,
    subject: "Email Verification",
    html,
  });
};

const verifyUserEmail = async (payload: IVerifyEmailPayload) => {
  const otp = payload.otp.trim();
  const email = payload.email.trim().toLowerCase();

  const isUserExist = await prisma.user.findUnique({
    where: { email },
  });

  if (!isUserExist) {
    throw new AppError("User does not exist", httpStatus.NOT_FOUND);
  }

  if (isUserExist.activeStatus === ActiveStatus.ACTIVE) {
    throw new AppError("User is already verified", httpStatus.BAD_REQUEST);
  }

  if (isUserExist.activeStatus === ActiveStatus.BLOCKED) {
    throw new AppError("User is blocked", httpStatus.BAD_REQUEST);
  }

  if (isUserExist.role !== Role.USER && isUserExist.role !== Role.AUTHOR) {
    throw new AppError("User role is not defined", httpStatus.BAD_REQUEST);
  }

  const otpKey = `user-registration-otp:${email}`;
  const redisOtp = await redisClient.get(otpKey);

  if (!redisOtp) {
    throw new AppError("OTP has expired or is invalid", httpStatus.BAD_REQUEST);
  }

  if (redisOtp !== otp) {
    throw new AppError("Invalid OTP", httpStatus.BAD_REQUEST);
  }

  await redisClient.del(otpKey);

  const userRegistrationKey = `user-registration-data:${email}`;
  const redisUserData = await redisClient.get(userRegistrationKey);

  if (!redisUserData) {
    throw new AppError("User does not exist", httpStatus.BAD_REQUEST);
  }

  const userPayload = JSON.parse(redisUserData);

  const createdUser = await prisma.user.create({
    data: {
      name: userPayload.name,
      email: userPayload.email,
      password: userPayload.password,
      role: userPayload.role,
    },
    omit: {
      password: true,
    },
  });

  await redisClient.del(userRegistrationKey);

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/user-welcome-email.ejs",
  );

  const templateData = {
    name: createdUser.name,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await transporter.sendMail({
    from: {
      name: "Cooking Recipes",
      address: config.email_sender,
    },
    to: email,
    subject: "Welcome to Cooking Recipes",
    html,
  });

  return createdUser;
};

const loginUser = async (payload: ILoginUser) => {
  const { email, password } = payload;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AppError("Invalid email or password", httpStatus.UNAUTHORIZED);
  }

  if (user.activeStatus === ActiveStatus.BLOCKED) {
    throw new AppError("User is blocked", httpStatus.FORBIDDEN);
  }

  const isPasswordMatched = await bcrypt.compare(password, user.password);

  if (!isPasswordMatched) {
    throw new AppError("Invalid email or password", httpStatus.UNAUTHORIZED);
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    accessToken,
    refreshToken,
  };
};

const getMe = async (user: IRequestUser) => {
  const isUserExists = await prisma.user.findUnique({
    where: { id: user.userId },
    omit: {
      password: true,
    },
  });
  if (!isUserExists) {
    throw new AppError("User not found", httpStatus.NOT_FOUND);
  }

  return isUserExists;
};

const refreshToken = async (refreshToken: string) => {
  const verifiedRefreshToken = jwtUtils.verifyToken(
    refreshToken,
    config.jwt_refresh_secret,
  );

  if (!verifiedRefreshToken.success) {
    throw new AppError(verifiedRefreshToken.error, httpStatus.UNAUTHORIZED);
  }

  const { userId } = verifiedRefreshToken.data as JwtPayload;

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user) {
    throw new AppError("Invalid user", httpStatus.UNAUTHORIZED);
  };

  if (user.activeStatus === "BLOCKED") {
    throw new AppError("User is blocked!", httpStatus.FORBIDDEN);
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  return { accessToken };
};

const forgotPassword = async (payload: IForgotPasswordPayload) => {
  const { email } = payload;

  const isUserExist = await prisma.user.findUnique({
    where: { email },
  });

  if (!isUserExist) {
    throw new AppError("User Does Not Exist!", httpStatus.NOT_FOUND);
  }

  if (isUserExist.activeStatus === ActiveStatus.BLOCKED) {
    throw new AppError("User is blocked!", httpStatus.FORBIDDEN);
  }

  const otp = crypto.randomInt(100000, 1000000).toString();

  const otpKey = `forgot-password-otp:${isUserExist.email}`;

  const expirationSeconds = 5 * 60;

  await redisClient.set(otpKey, otp, {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/forgot-password.ejs",
  );

  const templateData = {
    name: isUserExist.name,
    otp: otp,
    expirationMinutes: expirationSeconds / 60,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await transporter.sendMail({
    from: {
      name: "Cooking Recipes",
      address: config.email_sender,
    },
    to: isUserExist.email,
    subject: "Forgot Password OTP",
    html,
  });
};

const resetPassword = async (payload: IResetPasswordPayload) => {
  const email = payload.email.trim();
  const otp = payload.otp.trim();
  const newPassword = payload.newPassword.trim();

  const isUserExist = await prisma.user.findUnique({
    where: { email },
  });

  if (!isUserExist) {
    throw new AppError("User does not exist", httpStatus.NOT_FOUND);
  }

  if (isUserExist.activeStatus === ActiveStatus.BLOCKED) {
    throw new AppError("User is blocked", httpStatus.FORBIDDEN);
  }

  const otpKey = `forgot-password-otp:${isUserExist.email}`;
  const redisOtp = await redisClient.get(otpKey);

  if (!redisOtp) {
    throw new AppError("Invalid or expired OTP", httpStatus.BAD_REQUEST);
  }

  if (otp !== redisOtp) {
    throw new AppError("Invalid OTP", httpStatus.BAD_REQUEST);
  }

  const hashedPassword = await bcrypt.hash(
    newPassword,
    Number(config.bcrypt_salt_rounds),
  );

  await prisma.user.update({
    where: {
      email: isUserExist.email,
    },
    data: {
      password: hashedPassword,
    },
  });

  await redisClient.del([otpKey]);

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/reset-password-success.ejs",
  );

  const templateData = {
    name: isUserExist.name,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await transporter.sendMail({
    from: {
      name: "Cooking Recipes",
      address: config.email_sender,
    },
    to: isUserExist.email,
    subject: "Password Reset Successful",
    html,
  });
};

const changePassword = async (
  payload: IChangePasswordPayload,
    user: RequestUser,
) => {

  const oldPassword = payload.oldPassword.trim();
  const newPassword = payload.newPassword.trim();

  const existingUser = await prisma.user.findUnique({
    where: { id: user.userId },
  });

  if (!existingUser) {
    throw new AppError("User not found", httpStatus.NOT_FOUND);
  };

  const isPasswordMatched = await bcrypt.compare(
    oldPassword,
    existingUser.password,
  );

  if (!isPasswordMatched) {
    throw new AppError("Invalid old password", httpStatus.BAD_REQUEST);
  };

  const hashedPassword = await bcrypt.hash(
    newPassword,
    Number(config.bcrypt_salt_rounds),
  );

  await prisma.user.update({
    where: { id: user.userId },
    data: { password: hashedPassword },
  });

}

export const authService = {
  registerUser,
  verifyUserEmail,
  loginUser,
  getMe,
  refreshToken,
  forgotPassword,
  resetPassword,
  changePassword,
};
