import RiskSignal from "../models/RiskSignal.models.js";
import Insight from "../models/Insight.models.js";
import Task from "../models/Task.models.js";
import Project from "../models/Project.models.js";
import {
    RiskTypeEnum,
    TaskPriorityEnum,
    TaskStatusEnum,
} from "../utils/constants.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// A task with no activity for longer than this is stagnant
export const STAGNATION_DAYS = 3;

// How often a project's tasks are re-checked when its risks are read
export const PROJECT_EVALUATION_INTERVAL_MS = 5 * 60 * 1000;

// Signals for these types are resolved automatically when the condition ends
// (the task was worked on, finished, or its due date moved).
// STATUS_FLAPPING is based on a counter that never goes down, so it never ends.
const AUTO_RESOLVED_TYPES = [RiskTypeEnum.STAGNATION, RiskTypeEnum.OVERDUE];

const clampSeverity = (value) => Math.max(1, Math.min(5, Math.round(value)));

const lastActivity = (task) => task.lastActivityAt ?? task.updatedAt;

// ---- rules: each returns { base, message } when the risk applies, else null

const stagnationRule = (task, now) => {
    if (task.status === TaskStatusEnum.DONE) return null;
    const days = (now - lastActivity(task)) / DAY_MS;
    if (days <= STAGNATION_DAYS) return null;

    const start = task.priority === TaskPriorityEnum.CRITICAL ? 4 : 3;
    return {
        base: start + Math.floor(days / 2),
        message: `Task "${task.title}" has not been updated for ${days.toFixed(1)} days`,
    };
};

const flappingRule = (task) => {
    if (task.statusChanges < 3) return null;
    return {
        base: task.priority === TaskPriorityEnum.CRITICAL ? 5 : 4,
        message: `Task "${task.title}" status changed too frequently (${task.statusChanges} times)`,
    };
};

const overdueRule = (task, now) => {
    if (!task.dueDate || task.status === TaskStatusEnum.DONE) return null;
    const days = (now - task.dueDate) / DAY_MS;
    if (days <= 0) return null;
    return {
        base: 3 + Math.floor(days / 2),
        message: `Task "${task.title}" is overdue by ${days.toFixed(1)} days`,
    };
};

const RULES = {
    [RiskTypeEnum.STAGNATION]: stagnationRule,
    [RiskTypeEnum.STATUS_FLAPPING]: flappingRule,
    [RiskTypeEnum.OVERDUE]: overdueRule,
};

// A user resolved this risk after the task's last activity: they have seen
// it, so do not raise it again until something happens on the task.
const wasDismissed = (task, type) =>
    RiskSignal.exists({
        task: task._id,
        type,
        status: "resolved",
        autoResolved: { $ne: true },
        resolvedAt: { $gt: lastActivity(task) },
    });

// Brings the task's open risk signals in line with its current state.
// Safe to run any number of times: severities are computed from the task,
// never added to the stored value.
export const evaluateTaskRisk = async (task) => {
    const now = new Date();

    const ownerOpenTasks = await Task.countDocuments({
        owner: task.owner,
        status: { $ne: TaskStatusEnum.DONE },
    });
    const loadMultiplier = ownerOpenTasks > 5 ? 1.2 : 1;

    const results = Object.entries(RULES).map(([type, rule]) => ({
        type,
        result: rule(task, now),
    }));
    // Several risks on one task make each of them more serious
    const activeCount = results.filter((r) => r.result).length;

    let changedOpenSet = false;

    for (const { type, result } of results) {
        const open = await RiskSignal.findOne({
            task: task._id,
            type,
            status: "open",
        });

        if (!result) {
            if (open && AUTO_RESOLVED_TYPES.includes(type)) {
                open.status = "resolved";
                open.resolvedAt = now;
                open.autoResolved = true;
                await open.save();
                changedOpenSet = true;
            }
            continue;
        }

        const severity = clampSeverity(
            result.base * loadMultiplier + (activeCount - 1),
        );

        if (open) {
            if (open.severity !== severity || open.message !== result.message) {
                open.severity = severity;
                open.message = result.message;
                await open.save();
            }
            continue;
        }

        if (await wasDismissed(task, type)) continue;

        try {
            await RiskSignal.create({
                project: task.project,
                task: task._id,
                type,
                severity,
                message: result.message,
            });
            changedOpenSet = true;
        } catch (err) {
            // Another request created the same open signal first (unique index)
            if (err.code !== 11000) throw err;
        }
    }

    // The cached AI insight describes the old set of risks
    if (changedOpenSet) {
        await Insight.deleteOne({ project: task.project });
    }
};

// Re-checks every task in a project, at most once per interval.
// Stagnation can only be noticed by looking again later, so this runs when a
// project's risks are read. The claim on `risksEvaluatedAt` is atomic: when
// several requests arrive together, only one of them does the work.
export const evaluateProjectRisks = async (projectId) => {
    const claimed = await Project.findOneAndUpdate(
        {
            _id: projectId,
            $or: [
                { risksEvaluatedAt: null },
                {
                    risksEvaluatedAt: {
                        $lt: new Date(Date.now() - PROJECT_EVALUATION_INTERVAL_MS),
                    },
                },
            ],
        },
        { $set: { risksEvaluatedAt: new Date() } },
    );
    if (!claimed) return false;

    const tasks = await Task.find({ project: projectId });
    for (const task of tasks) {
        await evaluateTaskRisk(task);
    }
    return true;
};

// For read endpoints: a failed re-check is logged, and the request still
// returns the risks already stored.
export const refreshProjectRisks = async (projectId) => {
    try {
        await evaluateProjectRisks(projectId);
    } catch (err) {
        console.error(`Risk evaluation failed for project ${projectId}:`, err);
    }
};
