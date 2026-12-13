export const UserRolesEnum = {
    ADMIN: "admin",
    PROJECT_ADMIN: "project_admin",
    MEMBER: "member",
};

export const AvailableUserRole = Object.values(UserRolesEnum);

// Roles that may create, edit and delete tasks and add members.
// Editing or deleting the project and changing roles stay admin-only.
export const TaskManagerRoles = [
    UserRolesEnum.ADMIN,
    UserRolesEnum.PROJECT_ADMIN,
];

// Single source of truth for task statuses. These values are stored in
// MongoDB and used verbatim by the client, so change them together.
export const TaskStatusEnum = {
    TODO: "Todo",
    IN_PROGRESS: "In Progress",
    DONE: "Done",
};

export const AvailableTaskStatus = Object.values(TaskStatusEnum);

export const TaskPriorityEnum = {
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    CRITICAL: "Critical",
};

export const AvailableTaskPriority = Object.values(TaskPriorityEnum);

export const ProjectStatusEnum = {
    PENDING: "pending",
    ACTIVE: "active",
    COMPLETED: "completed",
    ARCHIVED: "archived",
};

export const AvailableProjectStatus = Object.values(ProjectStatusEnum);

export const RiskTypeEnum = {
    STAGNATION: "STAGNATION",
    FAKE_PROGRESS: "FAKE_PROGRESS",
    STATUS_FLAPPING: "STATUS_FLAPPING",
    OVERDUE: "OVERDUE",
};

export const AvailableRiskType = Object.values(RiskTypeEnum);
