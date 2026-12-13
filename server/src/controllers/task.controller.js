import Task from "../models/Task.models.js";
import { evaluateTaskRisk } from "../services/taskRiskEvaluator.js";
import Project from "../models/Project.models.js";
import RiskSignal from "../models/RiskSignal.models.js";
import Insight from "../models/Insight.models.js";
import asyncHandler from "../utils/async-handler.js";
import { ApiResponse } from "../utils/api-response.js";
import { TaskManagerRoles, TaskStatusEnum } from "../utils/constants.js";

export const createTask = asyncHandler(async (req, res) => {
    const { title, description, assignees, priority, dueDate } = req.body;
    const { id: projectId } = req.params;
    const userId = req.user._id;
    const project = await Project.findById(projectId);

    if (!project) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Project not found"));
    }
    const member = project.members.find(
        (m) => m.user.toString() === userId.toString(),
    );
    if (!member || !TaskManagerRoles.includes(member.role)) {
        return res
            .status(403)
            .json(
                new ApiResponse(403, null, "Only admins and project admins can create tasks"),
            );
    }
    const task = await Task.create({
        project: projectId,
        title,
        description,
        assignees,
        status: TaskStatusEnum.TODO,
        priority,
        dueDate,
        owner: userId,
    });
    res.status(201).json(
        new ApiResponse(201, task, "Task created successfully"),
    );
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    const userId = req.user._id;
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Task not found"));
    }

    const project = await Project.findById(task.project);
    if (!project) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Project not found"));
    }

    const isMember = project.members.some(
        (m) => m.user.toString() === userId.toString(),
    );

    if (!isMember) {
        return res
            .status(403)
            .json(
                new ApiResponse(
                    403,
                    null,
                    "Non-members cannot update task status",
                ),
            );
    }

    if (task.status !== status) {
        task.statusChanges += 1;
        task.status = status;
        task.updatedAt = new Date();
    }
    task.lastActivityAt = new Date();

    await task.save();
    await evaluateTaskRisk(task);

    res.status(200).json(
        new ApiResponse(200, task, "Task status updated successfully"),
    );
});

export const getTasks = asyncHandler(async (req, res) => {
    const { id: projectId } = req.params;
    const userId = req.user._id;

    const project = await Project.findById(projectId);
    if (!project) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Project not found"));
    }

    const isMember = project.members.some(
        (m) => m.user.toString() === userId.toString(),
    );

    if (!isMember) {
        return res
            .status(403)
            .json(
                new ApiResponse(
                    403,
                    null,
                    "Non-members cannot access tasks",
                ),
            );
    }

    const tasks = await Task.find({ project: projectId })
        .populate("assignees", "username email fullName avatar")
        .populate("owner", "username email fullName avatar");
    res.status(200).json(
        new ApiResponse(200, { tasks }, "Tasks fetched successfully"),
    );
});

export const getTaskDetails = asyncHandler(async (req, res) => {
    const { id: projectId, taskId } = req.params;
    const userId = req.user._id;

    const project = await Project.findById(projectId);
    if (!project) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Project not found"));
    }

    const isMember = project.members.some(
        (m) => m.user.toString() === userId.toString(),
    );

    if (!isMember) {
        return res
            .status(403)
            .json(
                new ApiResponse(
                    403,
                    null,
                    "Non-members cannot access task details",
                ),
            );
    }

    const task = await Task.findById(taskId);
    if (!task || task.project.toString() !== projectId.toString()) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Task not found in project"));
    }

    res.status(200).json(
        new ApiResponse(200, task, "Task details fetched successfully"),
    );
});

export const updateTask = asyncHandler(async (req, res) => {
    const { id: projectId, taskId } = req.params;
    const { title, description, assignees, priority, dueDate } = req.body;
    const userId = req.user._id;

    const project = await Project.findById(projectId);
    if (!project) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Project not found"));
    }

    const member = project.members.find(
        (m) => m.user.toString() === userId.toString(),
    );
    if (!member || !TaskManagerRoles.includes(member.role)) {
        return res
            .status(403)
            .json(
                new ApiResponse(403, null, "Only admins and project admins can update tasks"),
            );
    }

    const task = await Task.findById(taskId);
    if (!task || task.project.toString() !== projectId.toString()) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Task not found in project"));
    }

    // Apply only the fields that were sent, so a field can be cleared:
    // `||` treated "" and null as "not sent" and kept the old value.
    // (The validator already rejects an empty title.)
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (assignees !== undefined) task.assignees = assignees;
    if (priority !== undefined) task.priority = priority;
    // The form sends dueDate: "" when the date is removed
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    task.updatedAt = new Date();
    task.lastActivityAt = new Date();

    await task.save();
    await evaluateTaskRisk(task);
    res.status(200).json(
        new ApiResponse(200, task, "Task updated successfully"),
    );
});

export const deleteTask = asyncHandler(async (req, res) => {
    const { id: projectId, taskId } = req.params;
    const userId = req.user._id;

    const project = await Project.findById(projectId);
    if (!project) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Project not found"));
    }

    const member = project.members.find(
        (m) => m.user.toString() === userId.toString(),
    );
    if (!member || !TaskManagerRoles.includes(member.role)) {
        return res
            .status(403)
            .json(
                new ApiResponse(403, null, "Only admins and project admins can delete tasks"),
            );
    }

    // Match on project too: deleting first and checking after would let an
    // admin of one project delete tasks in another
    const task = await Task.findOneAndDelete({
        _id: taskId,
        project: projectId,
    });
    if (!task) {
        return res
            .status(404)
            .json(new ApiResponse(404, null, "Task not found in project"));
    }

    // Remove the deleted task's risk signals and the now-stale project insight
    await RiskSignal.deleteMany({ task: task._id });
    await Insight.deleteOne({ project: projectId });

    res.status(200).json(
        new ApiResponse(200, null, "Task deleted successfully"),
    );
});
