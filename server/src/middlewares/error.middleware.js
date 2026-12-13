import mongoose from "mongoose";
import { ApiError } from "../utils/api-error.js";

// Sends every error as JSON in the same shape as ApiResponse, so the client
// can always read `error.response.data.message`.
// Express 5 forwards both thrown errors and rejected promises here.

// Turns known library errors into an ApiError with the right status code.
const normalizeError = (err) => {
    if (err instanceof ApiError) return err;

    // Malformed JSON body (express.json)
    if (err.type === "entity.parse.failed") {
        return new ApiError(400, "Request body is not valid JSON");
    }

    // A route param or field that should be an ObjectId is not one
    if (err instanceof mongoose.Error.CastError) {
        return new ApiError(400, `Invalid value for ${err.path}`);
    }

    // Schema validation failed on save
    if (err instanceof mongoose.Error.ValidationError) {
        const errors = Object.values(err.errors).map((e) => ({
            [e.path]: e.message,
        }));
        return new ApiError(400, "Validation failed", errors);
    }

    // Unique index violation (e.g. duplicate email or username)
    if (err.code === 11000) {
        const fields = Object.keys(err.keyValue || {});
        return new ApiError(
            409,
            `${fields.join(", ") || "Value"} already exists`,
            fields.map((f) => ({ [f]: "already exists" })),
        );
    }

    // Errors from other libraries that carry an HTTP status
    const status = err.statusCode || err.status;
    if (Number.isInteger(status) && status >= 400 && status < 600) {
        return new ApiError(status, err.message);
    }

    // Unknown error: keep the message for development; hidden in production below
    return new ApiError(500, err.message || "Internal server error");
};

// eslint-disable-next-line no-unused-vars -- Express needs all 4 arguments
export const errorHandler = (err, req, res, next) => {
    const apiError = normalizeError(err);
    const isProduction = process.env.NODE_ENV === "production";

    // Log unexpected errors with their original stack; 4xx are expected
    if (apiError.statusCode >= 500) {
        console.error(`[${req.method} ${req.originalUrl}]`, err);
    }

    // Never send internal details of a 500 to the client in production
    const message =
        apiError.statusCode >= 500 && isProduction
            ? "Internal server error"
            : apiError.message;

    res.status(apiError.statusCode).json({
        statusCode: apiError.statusCode,
        data: null,
        message,
        success: false,
        // Only send plain error details; Error objects serialize to {}
        errors: Array.isArray(apiError.errors) ? apiError.errors : [],
        ...(isProduction ? {} : { stack: err.stack }),
    });
};

// Any request that matched no route
export const notFoundHandler = (req, res, next) => {
    next(
        new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`),
    );
};
