import { body } from "express-validator";
import {
    AvailableUserRole,
    AvailableProjectStatus,
} from "../utils/constants.js";

const createProjectValidator = [
    body("name").trim().notEmpty().withMessage("Project name is required"),
    body("description").optional().isString(),
    // The Project model requires a deadline, so the API does too.
    body("deadline")
        .notEmpty()
        .withMessage("Project deadline is required")
        .bail()
        .isISO8601()
        .withMessage("Deadline must be a valid date")
        .toDate(),
    body("status")
        .optional()
        .isIn(AvailableProjectStatus)
        .withMessage(
            `Status must be one of: ${AvailableProjectStatus.join(", ")}`,
        ),
];

const updateProjectValidator = [
    body("name")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Project name cannot be empty"),
    body("description").optional().isString(),
    body("deadline")
        .optional()
        .isISO8601()
        .withMessage("Deadline must be a valid date")
        .toDate(),
    body("status")
        .optional()
        .isIn(AvailableProjectStatus)
        .withMessage(
            `Status must be one of: ${AvailableProjectStatus.join(", ")}`,
        ),
];

// The client and controller both use `memberEmail`.
const addMemberValidator = [
    body("memberEmail")
        .trim()
        .isEmail()
        .withMessage("Valid member email is required"),
    body("role")
        .optional()
        .isIn(AvailableUserRole)
        .withMessage(`Role must be one of: ${AvailableUserRole.join(", ")}`),
];

const updateMemberValidator = [
    body("role")
        .isIn(AvailableUserRole)
        .withMessage(`Role must be one of: ${AvailableUserRole.join(", ")}`),
];

export {
    createProjectValidator,
    updateProjectValidator,
    addMemberValidator,
    updateMemberValidator,
};
