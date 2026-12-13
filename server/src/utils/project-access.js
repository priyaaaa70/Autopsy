import Project from "../models/Project.models.js";
import { ApiError } from "./api-error.js";

// Loads a project only if `userId` is one of its members.
// Answers 404 (not 403) for non-members so the API does not reveal
// which project IDs exist.
export const getProjectForMember = async (projectId, userId) => {
    const project = await Project.findOne({
        _id: projectId,
        "members.user": userId,
    });

    if (!project) {
        throw new ApiError(404, "Project not found");
    }

    return project;
};
