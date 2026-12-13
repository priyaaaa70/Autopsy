import { body } from "express-validator";
import {
    AvailableTaskStatus,
    AvailableTaskPriority,
} from "../utils/constants.js";

const statusMessage = `Status must be one of: ${AvailableTaskStatus.join(", ")}`;
const priorityMessage = `Priority must be one of: ${AvailableTaskPriority.join(", ")}`;

// The task form sends dueDate: "" when no date is picked, so empty values
// count as "not provided" ({ values: "falsy" }) instead of an invalid date.
const dueDateRule = () =>
    body("dueDate")
        .optional({ values: "falsy" })
        .isISO8601()
        .withMessage("Due date must be a valid date")
        .toDate();

const assigneesRules = () => [
    body("assignees")
        .optional()
        .isArray()
        .withMessage("Assignees must be an array of user IDs"),
    body("assignees.*").isMongoId().withMessage("Invalid assignee ID"),
];

const createTaskValidator = [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("description").optional().isString(),
    body("priority")
        .optional()
        .isIn(AvailableTaskPriority)
        .withMessage(priorityMessage),
    dueDateRule(),
    ...assigneesRules(),
];

const updateTaskStatusValidator = [
    body("status")
        .notEmpty()
        .withMessage("Status is required")
        .isIn(AvailableTaskStatus)
        .withMessage(statusMessage),
];

const updateTaskValidator = [
    body("title")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Title cannot be empty"),
    body("description").optional().isString(),
    body("priority")
        .optional()
        .isIn(AvailableTaskPriority)
        .withMessage(priorityMessage),
    dueDateRule(),
    ...assigneesRules(),
    body("status")
        .optional()
        .isIn(AvailableTaskStatus)
        .withMessage(statusMessage),
];

export { createTaskValidator, updateTaskStatusValidator, updateTaskValidator };
