import mongoose from "mongoose";
import { AvailableRiskType } from "../utils/constants.js";

const RiskSignalSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project",
        required: true,
    },
    task: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
    },
    type: {
        type: String,
        enum: AvailableRiskType,
        required: true,
    },
    severity: {
        type: Number, // 1–5
        required: true,
    },
    confidence: {
        type: Number, // 0–1
        default: 0.7,
    },
    message: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ["open", "acknowledged", "resolved"],
        default: "open",
    },
    resolvedAt: {
        type: Date,
    },
    // true when the evaluator resolved it because the condition ended;
    // false when a user resolved (dismissed) it
    autoResolved: {
        type: Boolean,
        default: false,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// At most one open signal per task and risk type, even when two evaluations
// run at the same time
RiskSignalSchema.index(
    { task: 1, type: 1 },
    {
        unique: true,
        partialFilterExpression: { status: "open", task: { $exists: true } },
    },
);

export default mongoose.model("RiskSignal", RiskSignalSchema);
