import { User } from "../models/User.models.js";
import asyncHandler from "../utils/async-handler.js";
import { ApiError } from "../utils/api-error.js";
import jwt from "jsonwebtoken";

export const verifyJWT = asyncHandler(async (req, res, next) => {
    // Prefer the token the client sends explicitly; fall back to the cookie
    const token =
        req.header("Authorization")?.replace("Bearer ", "") ||
        req.cookies?.accessToken;

    if (!token) {
        throw new ApiError(401, "Unauthorized Request");
    }

    try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
        );
        if (!user) {
            throw new ApiError(401, "Invalid Access Token");
        }
        req.user = user;
        next();
    } catch (error) {
        if (error instanceof ApiError) throw error;
        // jwt.verify failed: malformed, bad signature or expired
        throw new ApiError(401, "Invalid or expired access token");
    }
});
