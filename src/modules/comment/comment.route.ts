import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middlewares/checkAuth";
import { commentController } from "./comment.controller";
import { commentValidation } from "./comment.validation";
import { validateRequest } from "../../middlewares/validateRequest";

const router = Router();

router.post(
  "/",
  auth(Role.USER), validateRequest(commentValidation.createCommentSchema),
  commentController.createComment,
);

router.get("/comments/:commenterId", auth(Role.USER, Role.ADMIN), commentController.getCommentByCommenterId);

// router.get("/:postId", commentController.getCommentByPostId);

router.patch(
  "/:commentId",
  auth(Role.USER, Role.ADMIN), validateRequest(commentValidation.updateCommentSchema),
  commentController.updateComment,
);

router.delete(
  "/:commentId",
  auth(Role.USER, Role.ADMIN),
  commentController.deleteComment,
);

router.put(
  "/:commentId/moderate",
  auth(Role.ADMIN),
  commentController.moderateComment,
);

export const commentRoutes = router;
