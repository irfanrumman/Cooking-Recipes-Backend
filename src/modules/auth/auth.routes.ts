import { Router } from "express";
import { authController } from "./auth.controller";
import { auth } from "../../middlewares/checkAuth";
import { Role } from "../../../generated/prisma/enums";

const router = Router();

router.post("/register", authController.registerUser);
router.post("/verify-email", authController.verifyUserEmail);

router.post(
  "/login",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR),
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
  auth(Role.USER, Role.ADMIN, Role.AUTHOR),
  authController.forgotPassword,
);
router.post(
  "/reset-password",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR),
  authController.resetPassword,
);
router.post(
  "/change-password",
  auth(Role.USER, Role.ADMIN, Role.AUTHOR),
  authController.changePassword,
);

export const authRoutes = router;
