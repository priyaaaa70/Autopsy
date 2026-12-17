// The signed-in user's role in a project ("admin", "project_admin",
// "member"), or undefined if they are not a member. Works whether
// `members[].user` is populated or a plain id.
export const getMyRole = (project, userId) =>
    project?.members?.find((m) => (m.user?._id || m.user) === userId)?.role;
