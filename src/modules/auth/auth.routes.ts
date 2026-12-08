import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();

router.post("/register", authController.registerUser)
router.post("/verify-email", authController.verifyUserEmail)

router.post("/login", authController.loginUser);
router.get("/get-profile", authController.getMe);

router.post("/refresh-token", authController.refreshToken)
router.post("/forgot-password", authController.forgotPassword)

export const authRoutes = router;