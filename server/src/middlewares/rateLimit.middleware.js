import rateLimit from "express-rate-limit";
import { ApiError } from "../utils/api-error.js";

const MINUTE = 60 * 1000;

// All limits are per client IP. When one is hit, the request goes to the
// global error handler as a 429, so the client gets the usual JSON shape.
const limiter = ({ windowMs, limit, message, ...options }) =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8", // RateLimit / RateLimit-Policy headers
        legacyHeaders: false,
        handler: (req, res, next) => next(new ApiError(429, message)),
        ...options,
    });

// Password guessing: only failed logins count, so people sharing an IP
// (an office, a campus) are not locked out by each other's normal use.
export const LOGIN_LIMIT = 10;
export const loginLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: LOGIN_LIMIT,
    skipSuccessfulRequests: true,
    message: "Too many failed login attempts. Try again in 15 minutes.",
});

// Mass account creation
export const REGISTER_LIMIT = 5;
export const registerLimiter = limiter({
    windowMs: 60 * MINUTE,
    limit: REGISTER_LIMIT,
    message: "Too many accounts created from this network. Try again later.",
});

// Each of these sends an email: limit them to stop inbox flooding
export const EMAIL_LIMIT = 5;
export const emailLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: EMAIL_LIMIT,
    message: "Too many email requests. Try again in 15 minutes.",
});

// Guessing reset tokens / old passwords
export const PASSWORD_CHANGE_LIMIT = 10;
export const passwordChangeLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: PASSWORD_CHANGE_LIMIT,
    message: "Too many password attempts. Try again in 15 minutes.",
});

// LLM calls cost Groq quota
export const insightLimiter = limiter({
    windowMs: 15 * MINUTE,
    limit: 20,
    message: "Too many insight requests, slow down",
});
