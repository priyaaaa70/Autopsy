import express from "express";
import {
    registerUser,
    loginUser,
    verifyEmail,
    refreshAccessToken,
    forgotPasswordRequest,
    resetForgotPassword,
    getCurrentUser,
    resendEmailVerification,
    changeCurrentPassword,
    logoutUser,
    getUserById,
    getUsersByIds,
} from "../controllers/auth.controller.js";
import {
    userRegisterValidator,
    userLoginValidator,
    userForgotPasswordValidator,
    userResetForgotPasswordValidator,
    userChangePasswordValidator,
} from "../validators/user-auth.js";
import { validate } from "../middlewares/validate.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    emailLimiter,
    loginLimiter,
    passwordChangeLimiter,
    registerLimiter,
} from "../middlewares/rateLimit.middleware.js";

const router = express.Router();

router
    .route("/register")
    .post(registerLimiter, userRegisterValidator(), validate, registerUser);
router
    .route("/login")
    .post(loginLimiter, userLoginValidator(), validate, loginUser);
router.route("/verify-email/:verificationToken").get(verifyEmail);
router.route("/refresh-token").post(refreshAccessToken);
router
    .route("/forgot-password")
    .post(
        emailLimiter,
        userForgotPasswordValidator(),
        validate,
        forgotPasswordRequest,
    );
router
    .route("/reset-forgot-password/:resetToken")
    .post(
        passwordChangeLimiter,
        userResetForgotPasswordValidator(),
        validate,
        resetForgotPassword,
    );
router.route("/current-user").get(verifyJWT, getCurrentUser);
// Public: unverified users cannot log in. Takes the same { email } body as
// forgot-password.
router
    .route("/resend-verification-email")
    .post(
        emailLimiter,
        userForgotPasswordValidator(),
        validate,
        resendEmailVerification,
    );
router
    .route("/change-password")
    .post(
        verifyJWT,
        passwordChangeLimiter,
        userChangePasswordValidator(),
        validate,
        changeCurrentPassword,
    );
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/user/:userId").get(verifyJWT, getUserById);
router.route("/users").post(verifyJWT, getUsersByIds);

export default router;
