import { User } from "../models/User.models.js";
import Project from "../models/Project.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import asyncHandler from "../utils/async-handler.js";
import {
    emailVerificationMailgenContent,
    forgotPasswordMailgenContent,
    sendEmail,
} from "../utils/mail.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcrypt";
import {
    clearCookieOptions,
    tokenCookieOptions,
} from "../utils/auth-cookies.js";

// Sent in `errors` so the client can offer to resend the verification email
export const EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

// Compared against when a login email has no account (see loginUser)
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("not-a-real-password", 10);

const generateAccessAndRefreshToken = async (userID) => {
    try {
        const user = await User.findById(userID);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({
            validateBeforeSave: false,
        });
        return { accessToken, refreshToken };
    } catch (err) {
        throw new ApiError(500, "Error generating tokens", [err.message]);
    }
};

// Stores a fresh verification token on the user and emails the link
const sendVerificationEmail = async (user, req) => {
    const { unHashedToken, hashedToken, tokenExpiry } =
        user.generateTemporaryToken();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    await sendEmail({
        email: user.email,
        subject: "Verify your email",
        mailgenContent: emailVerificationMailgenContent(
            user.username,
            `${process.env.BACKEND_URL || `${req.protocol}://${req.get("host")}`}/api/auth/verify-email/${unHashedToken}`,
        ),
    });
};

const registerUser = asyncHandler(async (req, res) => {
    const { email, username, password, fullName } = req.body;
    const existingUser = await User.findOne({
        //check if username or email
        $or: [{ username }, { email }],
    });

    if (existingUser) {
        throw new ApiError(
            409,
            "User with this username or email already exists",
            [],
        );
    }
    const user = await User.create({
        email,
        password,
        username,
        fullName,
        isEmailVerified: false,
    });

    // Login needs a verified email, so an account whose email never went
    // out would be stuck. Remove it so the user can simply register again.
    try {
        await sendVerificationEmail(user, req);
    } catch {
        await User.deleteOne({ _id: user._id });
        throw new ApiError(
            502,
            "Could not send the verification email. Please try again.",
            [],
        );
    }

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    if (!createdUser) {
        throw new ApiError(500, "Error creating user", []);
    }

    res.status(201).json(
        new ApiResponse(
            201,
            {
                user: createdUser,
            },
            "User registered successfully",
        ),
    );
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        throw new ApiError(400, "Email and Password are required", []);
    }

    // One answer for "no such account" and "wrong password", so the login
    // form cannot be used to find out which emails are registered. For an
    // unknown email, still run a bcrypt comparison so both cases take about
    // the same time.
    const user = await User.findOne({ email });
    const isPasswordValid = user
        ? await user.isPasswordCorrect(password)
        : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

    if (!user || !isPasswordValid) {
        throw new ApiError(401, "Invalid email or password", []);
    }

    // Checked after the password, so only the account's owner learns that
    // the email is registered but unverified
    if (!user.isEmailVerified) {
        throw new ApiError(403, "Please verify your email before logging in", [
            EMAIL_NOT_VERIFIED,
        ]);
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
        user._id,
    );

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    return res
        .status(200)
        .cookie("accessToken", accessToken, tokenCookieOptions(accessToken))
        .cookie("refreshToken", refreshToken, tokenCookieOptions(refreshToken))
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken,
                },
                "User logged in successfully!",
            ),
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        { refreshToken: null },
        { new: true },
    );
    return res
        .status(200)
        .clearCookie("accessToken", clearCookieOptions())
        .clearCookie("refreshToken", clearCookieOptions())
        .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { user: req.user },
                "Current user fetched successfully",
            ),
        );
});

const verifyEmail = asyncHandler(async (req, res) => {
    const { verificationToken } = req.params;

    if (!verificationToken) {
        throw new ApiError(400, "Email verification token is required", []);
    }

    const hashedToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: { $gt: Date.now() },
    });

    // The link is opened from an email, so always land on the login page
    // with the outcome instead of showing raw JSON
    const loginURL = `${process.env.FRONTEND_URL || "http://localhost:5173"}/login`;

    if (!user) {
        return res.redirect(`${loginURL}?verified=invalid`);
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;
    await user.save({ validateBeforeSave: false });

    res.redirect(`${loginURL}?verified=true`);
});

// Public, because an unverified user cannot log in. The answer is the same
// for unknown, unverified and already verified emails, so it does not reveal
// which emails are registered.
const resendEmailVerification = asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });

    if (user && !user.isEmailVerified) {
        await sendVerificationEmail(user, req);
    }

    res.status(200).json(
        new ApiResponse(
            200,
            {},
            "If this email needs verifying, a new verification link has been sent",
        ),
    );
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken =
        req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Refresh token is required", []);
    }

    try {
        const decodedRefreshToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET,
        );
        const user = await User.findById(decodedRefreshToken?._id);
        // Unverified users lose sessions they opened before login required
        // verification
        if (
            !user ||
            user.refreshToken !== incomingRefreshToken ||
            !user.isEmailVerified
        ) {
            throw new ApiError(401, "Invalid refresh token", []);
        }
        // Rotates the refresh token: the old one stops working from here on
        const { accessToken, refreshToken: newRefreshToken } =
            await generateAccessAndRefreshToken(user._id);

        return res
            .status(200)
            .cookie("accessToken", accessToken, tokenCookieOptions(accessToken))
            .cookie(
                "refreshToken",
                newRefreshToken,
                tokenCookieOptions(newRefreshToken),
            )
            .json(
                new ApiResponse(
                    200,
                    { accessToken, refreshToken: newRefreshToken },
                    "Access token refreshed successfully",
                ),
            );
    } catch (error) {
        throw new ApiError(401, "Invalid refresh token", []);
    }
});

const forgotPasswordRequest = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Only registered users get an email, but the response is the same
    // either way, so this endpoint does not reveal which emails exist.
    if (user) {
        const { unHashedToken, hashedToken, tokenExpiry } =
            user.generateTemporaryToken();

        user.forgotPasswordToken = hashedToken;
        user.forgotPasswordExpiry = tokenExpiry;
        await user.save({ validateBeforeSave: false });

        await sendEmail({
            email: user.email,
            subject: "Reset your password request",
            mailgenContent: forgotPasswordMailgenContent(
                user.username,
                `${process.env.FRONTEND_URL}/reset-password/${unHashedToken}`,
            ),
        });
    }

    res.status(200).json(
        new ApiResponse(
            200,
            {},
            "If an account exists for this email, a password reset link has been sent",
        ),
    );
});

const resetForgotPassword = asyncHandler(async (req, res) => {
    const { resetToken } = req.params;
    const { newPassword } = req.body;

    if (!resetToken) {
        throw new ApiError(400, "Password reset token is required", []);
    }

    const hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    const user = await User.findOne({
        forgotPasswordToken: hashedToken,
        forgotPasswordExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new ApiError(400, "Token is invalid or expired!", []);
    }
    user.forgotPasswordExpiry = undefined;
    user.forgotPasswordToken = undefined;
    user.password = newPassword;
    await user.save({ validateBeforeSave: true });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password has been reset successfully"));
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
        throw new ApiError(
            400,
            "Old password and new password are required",
            [],
        );
    }

    const user = await User.findById(req.user?._id);

    const isPasswordValid = await user.isPasswordCorrect(oldPassword);
    if (!isPasswordValid) {
        throw new ApiError(401, "Old password is incorrect", []);
    }

    user.password = newPassword;
    await user.save({ validateBeforeSave: true });
    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password changed successfully"));
});

// Get user details by ID
const getUserById = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    // Only expose users who share a project with the requester (or yourself)
    const sharesProject =
        userId === req.user._id.toString() ||
        (await Project.exists({
            "members.user": { $all: [req.user._id, userId] },
        }));

    const user = sharesProject
        ? await User.findById(userId).select("avatar username fullName email")
        : null;

    if (!user) {
        throw new ApiError(404, "User not found", []);
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, { user }, "User details fetched successfully"),
        );
});

// Get multiple users by IDs
const getUsersByIds = asyncHandler(async (req, res) => {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        throw new ApiError(400, "User IDs array is required", []);
    }

    // Only users who share a project with the requester (or the requester)
    const visibleIds = await Project.distinct("members.user", {
        "members.user": req.user._id,
    });
    const visible = new Set(visibleIds.map(String));
    visible.add(req.user._id.toString());

    const users = await User.find({
        _id: { $in: userIds.filter((id) => visible.has(String(id))) },
    }).select("avatar username fullName email");

    return res
        .status(200)
        .json(new ApiResponse(200, { users }, "Users fetched successfully"));
});

export {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    verifyEmail,
    resendEmailVerification,
    refreshAccessToken,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword,
    getUserById,
    getUsersByIds,
};
