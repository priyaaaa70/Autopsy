import mongoose from "mongoose";
import {
    AvailableTaskPriority,
    AvailableTaskStatus,
    TaskPriorityEnum,
    TaskStatusEnum,
} from "../utils/constants.js";

const TaskSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project",
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: "",
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    assignees: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    ],
    status: {
        type: String,
        enum: AvailableTaskStatus,
        default: TaskStatusEnum.TODO,
    },
    priority: {
        type: String,
        enum: AvailableTaskPriority,
        default: TaskPriorityEnum.MEDIUM,
    },
    dueDate: {
        type: Date,
    },
    statusChanges: {
        type: Number,
        default: 0,
    },
    lastActivityAt: {
        type: Date,
        default: Date.now,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    updatedAt: {
        type: Date,
        default: Date.now,
    },
});

export default mongoose.model("Task", TaskSchema);
