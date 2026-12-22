import { z } from 'zod';
import { Role } from '../../../generated/prisma/enums';

const registerUserSchema = z.object({
    name: z.string()
        .trim()
        .min(2, "Name must be at least 2 characters"),

    email: z.string()
        .trim()
        .toLowerCase()
        .email("Please enter a valid email address"),

    password: z.string()
        .min(6, "Password must be at least 6 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/\d/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),

    role: z.preprocess(
        (value) =>
            typeof value === "string"
                ? value.toUpperCase()
                : value,
        z.enum([Role.USER, Role.AUTHOR], {
            message: "Role must be either USER or AUTHOR",
        })
    ),
});



const verifyEmailSchema = z.object({
  email: z.string()
        .trim()
        .toLowerCase()
        .email("Please enter your valid email address"),
  otp: z.string().length(6, 'Verification code must be 6 characters'),
});

const loginUserSchema = z.object({
  email: z.string()
        .trim()
        .toLowerCase()
        .email("Please enter a valid email address"),
  password: z.string()
        .min(6, "Password must be at least 6 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/\d/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
});



const updateUserProfileSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional(),
});


const forgotPasswordSchema = z.object({
  email: z.string()
        .trim()
        .toLowerCase()
        .email("Please enter a valid email address"),
});

const resetPasswordSchema = z.object({
  email: z.string()
        .trim()
        .toLowerCase()
        .email("Please enter a valid email address"),
  otp: z.string()
        .trim()
        .length(6, 'Verification code must be 6 characters'),
  newPassword: z.string()
        .min(6, "Password must be at least 6 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/\d/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
});

const changePasswordSchema = z.object({
  oldPassword: z.string()
        .min(6, "Your password must be at least 6 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/\d/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  newPassword: z.string()
        .min(6, "New password must be at least 6 characters")
        .regex(/[A-Z]/, "New password must contain at least one uppercase letter")
        .regex(/\d/, "New password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "New password must contain at least one special character"),
});

export type RegisterUser = z.infer<typeof registerUserSchema>;
export type LoginUser = z.infer<typeof loginUserSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
export type VerifyEmail = z.infer<typeof verifyEmailSchema>;
export type ForgotPassword = z.infer<typeof forgotPasswordSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;

export const authValidation = {
  registerUserSchema,
  verifyEmailSchema,
  loginUserSchema,
  updateUserProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
};