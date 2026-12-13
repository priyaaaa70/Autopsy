import mongoose from "mongoose";
import {
    AvailableProjectStatus,
    AvailableUserRole,
    ProjectStatusEnum,
    UserRolesEnum,
} from "../utils/constants.js";

const ProjectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        description: String,
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        members: [
            {
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true,
                },
                role: {
                    type: String,
                    enum: AvailableUserRole,
                    default: UserRolesEnum.MEMBER,
                },
                addedAt: {
                    type: Date,
                    default: Date.now,
                },
                _id: false,
            },
        ],
        status: {
            type: String,
            enum: AvailableProjectStatus,
            default: ProjectStatusEnum.PENDING,
        },
        deadline: {
            type: Date,
            required: true,
        },
        // When the risk evaluator last re-checked this project's tasks
        risksEvaluatedAt: {
            type: Date,
        },
    },
    { timestamps: true },
);

export default mongoose.model("Project", ProjectSchema);
