import { Router } from "express";
import { authController } from "./auth.controller";
import { auth } from "../../middlewares/checkAuth";
import { Role } from "../../../generated/prisma/enums";
import { validateRequest } from "../../middlewares/validateRequest";
import { authValidation } from "./auth.validation";

const router = Router();


router.post("/register", validateRequest(authValidation.registerUserSchema), authController.registerUser);

router.post("/verify-email", validateRequest(authValidation.verifyEmailSchema), authController.verifyUserEmail);

router.post(
  "/login",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR), validateRequest(authValidation.loginUserSchema),
  authController.loginUser,
);
router.post(
  "/logout",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR), 
  authController.logoutUser,
);

router.get(
  "/get-profile",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR),
  authController.getMe,
);

router.post(
  "/refresh-token",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR),
  authController.refreshToken,
);

router.post(
  "/forgot-password",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR), validateRequest(authValidation.forgotPasswordSchema),
  authController.forgotPassword,
);
router.post(
  "/reset-password",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR), validateRequest(authValidation.resetPasswordSchema),
  authController.resetPassword,
);
router.post(
  "/change-password",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR), 
  // validateRequest(authValidation.changePasswordSchema),
  authController.changePassword,
);

export const authRoutes = router;
