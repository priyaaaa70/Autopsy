import {
    useState,
    useEffect,
    useCallback,
    useRef,
    lazy,
    Suspense,
} from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
    projectsAPI,
    tasksAPI,
    risksAPI,
    insightsAPI,
} from "../../services/api";
import {
    ArrowLeft,
    Plus,
    Calendar,
    Users,
    AlertTriangle,
    Loader2,
    Edit,
    Trash2,
    CheckCircle2,
    Clock,
    MoreVertical,
    Lightbulb,
    RefreshCw,
    Mail,
    User,
    Shield,
} from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import Modal from "../../components/Modal";
import { useAuth } from "../../context/useAuth";
import { getMyRole } from "../../utils/projectRole";
import { usePolling } from "../../hooks/usePolling";

// The Markdown renderer is large, so it loads only once an insight is shown
const InsightText = lazy(() => import("../../components/InsightText"));

const ProjectDetails = () => {
    const { projectId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [project, setProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [projectHealth, setProjectHealth] = useState(null);
    const [insight, setInsight] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingInsight, setLoadingInsight] = useState(false);

    const [showTaskModal, setShowTaskModal] = useState(false);
    const [showMemberModal, setShowMemberModal] = useState(false);
    const [showUserInfoModal, setShowUserInfoModal] = useState(false);
    const [showEditRoleModal, setShowEditRoleModal] = useState(false);
    const [showStatusMenu, setShowStatusMenu] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedMember, setSelectedMember] = useState(null);
    const [editingTask, setEditingTask] = useState(null);
    const [openTaskMenu, setOpenTaskMenu] = useState(null);
    const [openMemberMenu, setOpenMemberMenu] = useState(null);

    const [taskForm, setTaskForm] = useState({
        title: "",
        description: "",
        priority: "Medium",
        dueDate: "",
        assignees: [],
    });

    const [memberEmail, setMemberEmail] = useState("");

    // Helper to get user info from member or assignee
    const handleUserClick = (user, role = null) => {
        setSelectedUser({ ...user, role });
        setShowUserInfoModal(true);
    };

    // Only the newest request may update the page, so a slow poll that
    // started before your own change cannot overwrite it with old data
    const latestRequest = useRef(0);

    // `background` is set by polling: no error toast for a network blip, but
    // still leave if the project was deleted or you were removed from it
    const fetchProjectData = useCallback(
        async ({ background = false } = {}) => {
            const requestId = ++latestRequest.current;
            try {
                const [projectRes, tasksRes, healthRes] = await Promise.all([
                    projectsAPI.getOne(projectId),
                    tasksAPI.getAll(projectId),
                    risksAPI.getProjectHealth(projectId).catch(() => null),
                ]);
                if (requestId !== latestRequest.current) return;

                setProject(projectRes.data.data);
                setTasks(tasksRes.data.data.tasks || []);
                if (healthRes) {
                    setProjectHealth(healthRes.data.data);
                }
            } catch (err) {
                if (requestId !== latestRequest.current) return;
                const gone = [403, 404].includes(err.response?.status);
                if (background && !gone) return;
                toast.error(
                    gone
                        ? "This project is no longer available"
                        : "Failed to load project",
                );
                navigate("/projects");
            } finally {
                setLoading(false);
            }
        },
        [projectId, navigate],
    );

    useEffect(() => {
        fetchProjectData();
    }, [fetchProjectData]);

    usePolling(() => fetchProjectData({ background: true }), 15000);

    const fetchInsight = async () => {
        setLoadingInsight(true);
        try {
            const response = await insightsAPI.getProjectInsight(projectId);
            setInsight(response.data.data);
        } catch {
            toast.error("Failed to generate insight");
        } finally {
            setLoadingInsight(false);
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();

        if (!taskForm.title.trim()) {
            toast.error("Task title is required");
            return;
        }

        try {
            if (editingTask) {
                await tasksAPI.update(projectId, editingTask._id, taskForm);
                toast.success("Task updated successfully");
            } else {
                await tasksAPI.create(projectId, taskForm);
                toast.success("Task created successfully");
            }

            setShowTaskModal(false);
            setEditingTask(null);
            setTaskForm({
                title: "",
                description: "",
                priority: "Medium",
                dueDate: "",
                assignees: [],
            });
            fetchProjectData();
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to save task");
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!confirm("Are you sure you want to delete this task?")) return;

        try {
            await tasksAPI.delete(projectId, taskId);
            toast.success("Task deleted successfully");
            fetchProjectData();
        } catch {
            toast.error("Failed to delete task");
        }
        setOpenTaskMenu(null);
    };

    const handleUpdateTaskStatus = async (taskId, status) => {
        try {
            await tasksAPI.updateStatus(projectId, taskId, status);
            toast.success("Status updated");
            fetchProjectData();
        } catch {
            toast.error("Failed to update status");
        }
    };

    const handleAddMember = async (e) => {
        e.preventDefault();

        if (!memberEmail.trim()) {
            toast.error("Email is required");
            return;
        }

        try {
            await projectsAPI.addMember(projectId, {
                memberEmail: memberEmail,
            });

            toast.success("Member added successfully");
            setMemberEmail("");
            setShowMemberModal(false);
            fetchProjectData();
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to add member",
            );
        }
    };

    const handleUpdateMemberRole = async (memberId, newRole) => {
        try {
            await projectsAPI.updateMemberRole(projectId, memberId, newRole);
            toast.success("Role updated successfully");
            setShowEditRoleModal(false);
            setSelectedMember(null);
            fetchProjectData();
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to update role",
            );
        }
    };

    const handleRemoveMember = async (memberId) => {
        if (
            !confirm(
                "Are you sure you want to remove this member from the project?",
            )
        )
            return;

        try {
            await projectsAPI.deleteMember(projectId, memberId);
            toast.success("Member removed successfully");
            setOpenMemberMenu(null);
            fetchProjectData();
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to remove member",
            );
        }
    };

    const handleUpdateProjectStatus = async (newStatus) => {
        try {
            await projectsAPI.update(projectId, { status: newStatus });
            toast.success(`Project status updated to ${newStatus}`);
            setShowStatusMenu(false);
            fetchProjectData();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                    "Failed to update project status",
            );
        }
    };

    // What the logged-in user may do in this project. The server enforces the
    // same rules; this only hides controls that would be rejected.
    //   admin:         everything
    //   project_admin: manage tasks, add members, remove plain members
    //   member:        view, and change task status
    const myRole = getMyRole(project, user?._id);
    const isAdmin = myRole === "admin";
    const canManageTasks = isAdmin || myRole === "project_admin";
    const canManageMember = (member) => {
        const memberId = member.user?._id;
        // Nobody can change themselves or the project owner
        if (memberId === user?._id || memberId === project?.owner) return false;
        return isAdmin || (canManageTasks && member.role === "member");
    };

    const getRiskScoreColor = (score) => {
        if (score > 80) return "text-red-700";
        if (score > 50) return "text-yellow-700";
        return "text-green-700";
    };

    const tasksByStatus = {
        Todo: tasks.filter((t) => t.status === "Todo"),
        "In Progress": tasks.filter((t) => t.status === "In Progress"),
        Done: tasks.filter((t) => t.status === "Done"),
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-accent-ink animate-spin" />
            </div>
        );
    }

    if (!project) return null;

    return (
        <div className="space-y-6">
            {/* Header: actions wrap below the title on narrow screens */}
            <div className="flex flex-wrap items-center gap-4">
                <button
                    type="button"
                    onClick={() => navigate("/projects")}
                    aria-label="Back to projects"
                    className="p-2.5 text-muted hover:text-ink hover:bg-subtle rounded-xl transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <div className="flex-1 min-w-[12rem]">
                    <h1 className="text-2xl font-bold text-ink">
                        {project.name}
                    </h1>
                    <p className="text-muted">
                        {project.description || "No description"}
                    </p>
                </div>

                {/* Project Status Button */}
                <div className="relative">
                    <button
                        onClick={() => setShowStatusMenu(!showStatusMenu)}
                        disabled={!isAdmin}
                        title={
                            isAdmin
                                ? undefined
                                : "Only admins can change the project status"
                        }
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all border ${
                            project.status === "completed"
                                ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                : project.status === "active"
                                  ? "bg-accent-soft text-accent-ink border-violet-200 hover:bg-violet-200"
                                  : project.status === "archived"
                                    ? "bg-subtle text-muted border-line-strong hover:bg-subtle"
                                    : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                        }`}
                    >
                        {project.status === "completed" ? (
                            <CheckCircle2 className="w-4 h-4" />
                        ) : project.status === "active" ? (
                            <Clock className="w-4 h-4" />
                        ) : project.status === "archived" ? (
                            <AlertTriangle className="w-4 h-4" />
                        ) : (
                            <Clock className="w-4 h-4" />
                        )}
                        {project.status?.charAt(0).toUpperCase() +
                            project.status?.slice(1) || "Pending"}
                    </button>

                    {showStatusMenu && (
                        <div className="absolute right-0 top-12 z-20 bg-surface border border-line rounded-xl shadow-lg py-1 min-w-[160px]">
                            {["pending", "active", "completed", "archived"].map(
                                (status) => (
                                    <button
                                        key={status}
                                        onClick={() =>
                                            handleUpdateProjectStatus(status)
                                        }
                                        className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 transition-colors ${
                                            project.status === status
                                                ? "bg-subtle text-ink"
                                                : "text-ink-soft hover:bg-subtle"
                                        }`}
                                    >
                                        {status === "completed" ? (
                                            <CheckCircle2 className="w-4 h-4 text-green-700" />
                                        ) : status === "active" ? (
                                            <Clock className="w-4 h-4 text-accent-ink" />
                                        ) : status === "archived" ? (
                                            <AlertTriangle className="w-4 h-4 text-muted" />
                                        ) : (
                                            <Clock className="w-4 h-4 text-yellow-700" />
                                        )}
                                        {status.charAt(0).toUpperCase() +
                                            status.slice(1)}
                                        {project.status === status && (
                                            <CheckCircle2 className="w-4 h-4 text-purple-700 ml-auto" />
                                        )}
                                    </button>
                                ),
                            )}
                        </div>
                    )}
                </div>

                {isAdmin && (
                    <Link
                        to={`/projects/${projectId}/edit`}
                        className="flex items-center gap-2 px-4 py-2.5 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                    >
                        <Edit className="w-4 h-4" />
                        Edit
                    </Link>
                )}
            </div>

            {/* Project Info */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                <div className="bg-surface rounded-2xl p-4 border border-line card-hover">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-accent-soft rounded-xl flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-accent-ink" />
                        </div>
                        <div>
                            <p className="text-muted text-sm">Deadline</p>
                            <p className="text-ink font-medium">
                                {project.deadline
                                    ? format(
                                          new Date(project.deadline),
                                          "MMM d, yyyy",
                                      )
                                    : "Not set"}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-surface rounded-2xl p-4 border border-line card-hover">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                            <Users className="w-5 h-5 text-purple-700" />
                        </div>
                        <div>
                            <p className="text-muted text-sm">Team</p>
                            <p className="text-ink font-medium">
                                {project.members?.length || 1} members
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-surface rounded-2xl p-4 border border-line card-hover">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                            <CheckCircle2 className="w-5 h-5 text-green-700" />
                        </div>
                        <div>
                            <p className="text-muted text-sm">Progress</p>
                            <p className="text-ink font-medium">
                                {tasksByStatus["Done"].length}/{tasks.length}{" "}
                                tasks done
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-surface rounded-2xl p-4 border border-line card-hover">
                    <div className="flex items-center gap-3">
                        <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                projectHealth?.riskScore > 50
                                    ? "bg-red-50"
                                    : "bg-green-50"
                            }`}
                        >
                            <AlertTriangle
                                className={`w-5 h-5 ${getRiskScoreColor(
                                    projectHealth?.riskScore || 0,
                                )}`}
                            />
                        </div>
                        <div>
                            <p className="text-muted text-sm">Risk score</p>
                            <p
                                className={`font-medium ${getRiskScoreColor(
                                    projectHealth?.riskScore || 0,
                                )}`}
                            >
                                {projectHealth
                                    ? `${projectHealth.riskScore} / 100`
                                    : "N/A"}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Insight */}
            <div className="bg-surface rounded-2xl border border-line p-5">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-yellow-50 rounded-lg flex items-center justify-center">
                            <Lightbulb className="w-4 h-4 text-yellow-700" />
                        </div>
                        <h2 className="text-lg font-semibold text-ink">
                            AI Insight
                        </h2>
                    </div>
                    <button
                        onClick={fetchInsight}
                        disabled={loadingInsight}
                        className="flex items-center gap-2 px-4 py-2 bg-subtle hover:bg-line text-ink text-sm rounded-xl transition-all border border-line"
                    >
                        {loadingInsight ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <RefreshCw className="w-4 h-4" />
                        )}
                        Generate
                    </button>
                </div>
                {insight ? (
                    <Suspense
                        fallback={
                            <p className="text-ink-soft whitespace-pre-line">
                                {insight.insight}
                            </p>
                        }
                    >
                        <InsightText text={insight.insight} />
                    </Suspense>
                ) : (
                    <p className="text-muted">
                        Click "Generate" to get AI-powered insights about your
                        project.
                    </p>
                )}
            </div>

            {/* Task Board */}
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-ink">Tasks</h2>
                {canManageTasks && (
                    <button
                        onClick={() => {
                            setEditingTask(null);
                            setTaskForm({
                                title: "",
                                description: "",
                                priority: "Medium",
                                dueDate: "",
                                assignees: [],
                            });
                            setShowTaskModal(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Add Task
                    </button>
                )}
            </div>

            {/* Kanban Board */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {Object.entries(tasksByStatus).map(([status, statusTasks]) => (
                    <div key={status} className="rounded-2xl">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-ink font-medium flex items-center gap-2">
                                <span
                                    className={`w-3 h-3 rounded-full ${
                                        status === "Todo"
                                            ? "bg-muted"
                                            : status === "In Progress"
                                              ? "bg-accent"
                                              : "bg-green-500"
                                    }`}
                                />
                                {status}
                            </h3>
                            <span className="text-muted text-sm px-2 py-0.5 bg-subtle rounded-lg">
                                {statusTasks.length}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {statusTasks.map((task) => (
                                <div
                                    key={task._id}
                                    className="bg-surface rounded-xl p-4 border border-line hover:border-line-strong transition-all card-hover"
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <h4 className="text-ink font-medium">
                                            {task.title}
                                        </h4>
                                        {canManageTasks && (
                                            <div className="relative">
                                                <button
                                                    onClick={() =>
                                                        setOpenTaskMenu(
                                                            openTaskMenu ===
                                                                task._id
                                                                ? null
                                                                : task._id,
                                                        )
                                                    }
                                                    aria-label={`Actions for ${task.title}`}
                                                    aria-haspopup="menu"
                                                    aria-expanded={
                                                        openTaskMenu ===
                                                        task._id
                                                    }
                                                    className="p-3 sm:p-1.5 text-muted hover:text-ink hover:bg-subtle rounded-lg transition-colors"
                                                >
                                                    <MoreVertical
                                                        className="w-4 h-4"
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                                {openTaskMenu === task._id && (
                                                    <>
                                                        <div
                                                            className="fixed inset-0 z-10"
                                                            onClick={() =>
                                                                setOpenTaskMenu(
                                                                    null,
                                                                )
                                                            }
                                                        />
                                                        <div className="absolute right-0 top-6 w-40 bg-subtle rounded-xl shadow-xl z-20 py-1 border border-line">
                                                            <button
                                                                onClick={() => {
                                                                    setEditingTask(
                                                                        task,
                                                                    );
                                                                    setTaskForm(
                                                                        {
                                                                            title: task.title,
                                                                            description:
                                                                                task.description ||
                                                                                "",
                                                                            priority:
                                                                                task.priority,
                                                                            dueDate:
                                                                                task.dueDate?.split(
                                                                                    "T",
                                                                                )[0] ||
                                                                                "",
                                                                            // getTasks populates assignees; the form and API work with IDs
                                                                            assignees:
                                                                                (
                                                                                    task.assignees ||
                                                                                    []
                                                                                ).map(
                                                                                    (
                                                                                        a,
                                                                                    ) =>
                                                                                        a?._id ||
                                                                                        a,
                                                                                ),
                                                                        },
                                                                    );
                                                                    setShowTaskModal(
                                                                        true,
                                                                    );
                                                                    setOpenTaskMenu(
                                                                        null,
                                                                    );
                                                                }}
                                                                className="flex items-center gap-2 w-full px-3 py-2 text-ink-soft hover:bg-line transition-colors"
                                                            >
                                                                <Edit className="w-4 h-4" />
                                                                Edit
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    handleDeleteTask(
                                                                        task._id,
                                                                    )
                                                                }
                                                                className="flex items-center gap-2 w-full px-3 py-2 text-red-700 hover:bg-line transition-colors"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {task.description && (
                                        <p className="text-muted text-sm mb-3 line-clamp-2">
                                            {task.description}
                                        </p>
                                    )}

                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`text-xs font-medium px-2 py-0.5 rounded-lg ${
                                                task.priority === "Critical"
                                                    ? "bg-red-50 text-red-700"
                                                    : task.priority === "High"
                                                      ? "bg-orange-50 text-orange-700"
                                                      : task.priority ===
                                                          "Medium"
                                                        ? "bg-yellow-50 text-yellow-700"
                                                        : "bg-green-50 text-green-700"
                                            }`}
                                        >
                                            {task.priority}
                                        </span>
                                        {task.dueDate && (
                                            <span className="text-muted text-xs flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {format(
                                                    new Date(task.dueDate),
                                                    "MMM d",
                                                )}
                                            </span>
                                        )}
                                    </div>

                                    {/* Assignees */}
                                    {task.assignees &&
                                        task.assignees.length > 0 && (
                                            <div className="flex items-center gap-2 mt-2">
                                                <Users className="w-3 h-3 text-muted" />
                                                <div className="flex -space-x-1">
                                                    {task.assignees
                                                        .slice(0, 4)
                                                        .map(
                                                            (assignee, idx) => (
                                                                <button
                                                                    key={
                                                                        assignee._id ||
                                                                        assignee ||
                                                                        idx
                                                                    }
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.stopPropagation();
                                                                        handleUserClick(
                                                                            assignee,
                                                                        );
                                                                    }}
                                                                    className="w-6 h-6 bg-accent rounded-full flex items-center justify-center text-white text-[10px] font-medium border-2 border-line hover:scale-110 transition-transform cursor-pointer"
                                                                    title={
                                                                        assignee.username ||
                                                                        "Assignee"
                                                                    }
                                                                >
                                                                    {assignee.username?.[0]?.toUpperCase() ||
                                                                        "U"}
                                                                </button>
                                                            ),
                                                        )}
                                                    {task.assignees.length >
                                                        4 && (
                                                        <div className="w-6 h-6 bg-line rounded-full flex items-center justify-center text-ink text-[10px] font-medium border-2 border-line">
                                                            +
                                                            {task.assignees
                                                                .length - 4}
                                                        </div>
                                                    )}
                                                </div>
                                                <span className="text-muted text-xs">
                                                    {task.assignees.length}{" "}
                                                    assigned
                                                </span>
                                            </div>
                                        )}

                                    {/* Status change buttons */}
                                    <div className="flex gap-2 mt-3 pt-3 border-t border-line">
                                        {status !== "Todo" && (
                                            <button
                                                onClick={() =>
                                                    handleUpdateTaskStatus(
                                                        task._id,
                                                        "Todo",
                                                    )
                                                }
                                                className="flex-1 py-3 sm:py-1.5 text-xs bg-subtle hover:bg-line text-ink-soft rounded-lg transition-colors"
                                            >
                                                Todo
                                            </button>
                                        )}
                                        {status !== "In Progress" && (
                                            <button
                                                onClick={() =>
                                                    handleUpdateTaskStatus(
                                                        task._id,
                                                        "In Progress",
                                                    )
                                                }
                                                className="flex-1 py-3 sm:py-1.5 text-xs bg-accent-soft hover:bg-violet-200 text-accent-ink rounded-lg transition-colors"
                                            >
                                                In Progress
                                            </button>
                                        )}
                                        {status !== "Done" && (
                                            <button
                                                onClick={() =>
                                                    handleUpdateTaskStatus(
                                                        task._id,
                                                        "Done",
                                                    )
                                                }
                                                className="flex-1 py-3 sm:py-1.5 text-xs bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-colors"
                                            >
                                                Done
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {statusTasks.length === 0 && (
                                <div className="text-center py-8 text-muted text-sm">
                                    No tasks
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Team Members */}
            <div className="bg-surface rounded-2xl border border-line p-5">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                        <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
                            <Users className="w-4 h-4 text-purple-700" />
                        </div>
                        Team Members ({project.members?.length || 0})
                    </h2>
                    {canManageTasks && (
                        <button
                            onClick={() => setShowMemberModal(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-subtle hover:bg-line text-ink text-sm rounded-xl transition-all border border-line"
                        >
                            <Plus className="w-4 h-4" />
                            Add Member
                        </button>
                    )}
                </div>

                <div className="divide-y divide-line">
                    {project.members?.map((member, index) => (
                        <div
                            key={index}
                            className="flex items-center gap-4 py-3 px-2 hover:bg-subtle rounded-xl transition-colors relative"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    handleUserClick(member.user, member.role)
                                }
                                className="flex items-center gap-4 flex-1 min-w-0 text-left rounded-xl"
                            >
                                {member.user?.avatar?.url ? (
                                    <img
                                        src={member.user.avatar.url}
                                        alt={member.user.username}
                                        className="w-10 h-10 rounded-xl object-cover"
                                    />
                                ) : (
                                    <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center text-white text-sm font-medium">
                                        {member.user?.username?.[0]?.toUpperCase() ||
                                            "U"}
                                    </div>
                                )}
                                <div className="flex-1">
                                    <p className="text-ink font-medium">
                                        {member.user?.fullName ||
                                            member.user?.username ||
                                            "User"}
                                    </p>
                                    <p className="text-muted text-sm">
                                        @{member.user?.username || "unknown"} •{" "}
                                        {member.user?.email || "No email"}
                                    </p>
                                </div>
                            </button>
                            <div className="flex items-center gap-2">
                                <span
                                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                                        member.role === "admin"
                                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                                            : member.role === "project_admin"
                                              ? "bg-accent-soft text-accent-ink border border-violet-200"
                                              : "bg-line text-ink-soft"
                                    }`}
                                >
                                    {member.role === "admin"
                                        ? "Admin"
                                        : member.role === "project_admin"
                                          ? "Project Admin"
                                          : "Member"}
                                </span>

                                {/* Action menu for admins - can't modify self or the owner */}
                                {canManageMember(member) && (
                                    <div className="relative">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenMemberMenu(
                                                    openMemberMenu ===
                                                        member.user?._id
                                                        ? null
                                                        : member.user?._id,
                                                );
                                            }}
                                            aria-label={`Actions for ${
                                                member.user?.fullName ||
                                                member.user?.username ||
                                                "member"
                                            }`}
                                            aria-haspopup="menu"
                                            aria-expanded={
                                                openMemberMenu ===
                                                member.user?._id
                                            }
                                            className="p-3 sm:p-1.5 hover:bg-line rounded-lg transition-colors"
                                        >
                                            <MoreVertical
                                                className="w-4 h-4 text-muted"
                                                aria-hidden="true"
                                            />
                                        </button>

                                        {openMemberMenu ===
                                            member.user?._id && (
                                            <div className="absolute right-0 top-8 z-20 bg-surface border border-line rounded-xl shadow-lg py-1 min-w-[140px]">
                                                {isAdmin && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedMember(
                                                                member,
                                                            );
                                                            setShowEditRoleModal(
                                                                true,
                                                            );
                                                            setOpenMemberMenu(
                                                                null,
                                                            );
                                                        }}
                                                        className="w-full px-3 py-2 text-left text-sm text-ink-soft hover:bg-subtle flex items-center gap-2 transition-colors"
                                                    >
                                                        <Shield className="w-4 h-4" />
                                                        Edit Role
                                                    </button>
                                                )}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRemoveMember(
                                                            member.user?._id,
                                                        );
                                                    }}
                                                    className="w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-subtle flex items-center gap-2 transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    Remove
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    {(!project.members || project.members.length === 0) && (
                        <div className="text-center py-8 text-muted">
                            No team members yet
                        </div>
                    )}
                </div>
            </div>

            {/* Task Modal */}
            <Modal
                isOpen={showTaskModal}
                onClose={() => {
                    setShowTaskModal(false);
                    setEditingTask(null);
                }}
                title={editingTask ? "Edit Task" : "Create Task"}
            >
                <form onSubmit={handleCreateTask} className="space-y-4">
                    <div>
                        <label
                            htmlFor="task-title"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Title <span className="text-red-700">*</span>
                        </label>
                        <input
                            id="task-title"
                            type="text"
                            value={taskForm.title}
                            onChange={(e) =>
                                setTaskForm({
                                    ...taskForm,
                                    title: e.target.value,
                                })
                            }
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            placeholder="Task title"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="task-description"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Description
                        </label>
                        <textarea
                            id="task-description"
                            value={taskForm.description}
                            onChange={(e) =>
                                setTaskForm({
                                    ...taskForm,
                                    description: e.target.value,
                                })
                            }
                            rows={3}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all resize-none input-glow"
                            placeholder="Task description"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="task-priority"
                                className="block text-sm font-medium text-ink-soft mb-2"
                            >
                                Priority
                            </label>
                            <select
                                id="task-priority"
                                value={taskForm.priority}
                                onChange={(e) =>
                                    setTaskForm({
                                        ...taskForm,
                                        priority: e.target.value,
                                    })
                                }
                                className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="task-due-date"
                                className="block text-sm font-medium text-ink-soft mb-2"
                            >
                                Due Date
                            </label>
                            <input
                                id="task-due-date"
                                type="date"
                                value={taskForm.dueDate}
                                onChange={(e) =>
                                    setTaskForm({
                                        ...taskForm,
                                        dueDate: e.target.value,
                                    })
                                }
                                className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            />
                        </div>
                    </div>

                    {/* Assignees Selection */}
                    <div>
                        <p
                            id="task-assignees-label"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Assignees
                        </p>
                        <div
                            role="group"
                            aria-labelledby="task-assignees-label"
                            className="space-y-2 max-h-40 overflow-y-auto"
                        >
                            {project.members?.map((member) => (
                                <label
                                    key={member.user?._id || member.user}
                                    className="flex items-center gap-3 p-3 bg-subtle rounded-xl cursor-pointer hover:bg-subtle transition-colors"
                                >
                                    <input
                                        type="checkbox"
                                        checked={taskForm.assignees.includes(
                                            member.user?._id || member.user,
                                        )}
                                        onChange={(e) => {
                                            const memberId =
                                                member.user?._id || member.user;
                                            if (e.target.checked) {
                                                setTaskForm({
                                                    ...taskForm,
                                                    assignees: [
                                                        ...taskForm.assignees,
                                                        memberId,
                                                    ],
                                                });
                                            } else {
                                                setTaskForm({
                                                    ...taskForm,
                                                    assignees:
                                                        taskForm.assignees.filter(
                                                            (id) =>
                                                                id !== memberId,
                                                        ),
                                                });
                                            }
                                        }}
                                        className="w-4 h-4 text-accent-ink bg-line border-line-strong rounded focus:ring-violet-500/30"
                                    />
                                    <div className="w-6 h-6 bg-accent rounded-lg flex items-center justify-center text-white text-xs font-medium">
                                        {member.user?.username?.[0]?.toUpperCase() ||
                                            "U"}
                                    </div>
                                    <span className="text-ink text-sm">
                                        {member.user?.username ||
                                            member.user?.email ||
                                            "User"}
                                    </span>
                                    <span className="text-muted text-xs capitalize ml-auto">
                                        {member.role}
                                    </span>
                                </label>
                            ))}
                            {(!project.members ||
                                project.members.length === 0) && (
                                <p className="text-muted text-sm">
                                    No team members available
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => {
                                setShowTaskModal(false);
                                setEditingTask(null);
                            }}
                            className="flex-1 px-4 py-3 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-3 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                        >
                            {editingTask ? "Update Task" : "Create Task"}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Member Modal */}
            <Modal
                isOpen={showMemberModal}
                onClose={() => setShowMemberModal(false)}
                title="Add Team Member"
                size="sm"
            >
                <form onSubmit={handleAddMember} className="space-y-4">
                    <div>
                        <label
                            htmlFor="member-email"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Email Address
                        </label>
                        <input
                            id="member-email"
                            type="email"
                            value={memberEmail}
                            onChange={(e) => setMemberEmail(e.target.value)}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            placeholder="member@example.com"
                        />
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => setShowMemberModal(false)}
                            className="flex-1 px-4 py-3 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-3 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                        >
                            Add Member
                        </button>
                    </div>
                </form>
            </Modal>

            {/* User Info Modal */}
            <Modal
                isOpen={showUserInfoModal}
                onClose={() => {
                    setShowUserInfoModal(false);
                    setSelectedUser(null);
                }}
                title="User Information"
                size="sm"
            >
                {selectedUser && (
                    <div className="space-y-6">
                        {/* User Avatar and Name */}
                        <div className="flex flex-col items-center text-center">
                            {selectedUser.avatar?.url ? (
                                <img
                                    src={selectedUser.avatar.url}
                                    alt={selectedUser.username}
                                    className="w-20 h-20 rounded-full object-cover mb-4"
                                />
                            ) : (
                                <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center text-white text-2xl font-bold mb-4">
                                    {selectedUser.username?.[0]?.toUpperCase() ||
                                        "U"}
                                </div>
                            )}
                            <h3 className="text-xl font-semibold text-ink">
                                {selectedUser.fullName ||
                                    selectedUser.username ||
                                    "User"}
                            </h3>
                            <p className="text-muted">
                                @{selectedUser.username || "unknown"}
                            </p>
                        </div>

                        {/* User Details */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-3 p-3 bg-subtle rounded-xl">
                                <Mail className="w-5 h-5 text-accent-ink" />
                                <div>
                                    <p className="text-muted text-xs">Email</p>
                                    <p className="text-ink">
                                        {selectedUser.email ||
                                            "No email available"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-3 bg-subtle rounded-xl">
                                <User className="w-5 h-5 text-green-700" />
                                <div>
                                    <p className="text-muted text-xs">
                                        Username
                                    </p>
                                    <p className="text-ink">
                                        {selectedUser.username || "Unknown"}
                                    </p>
                                </div>
                            </div>

                            {selectedUser.role && (
                                <div className="flex items-center gap-3 p-3 bg-subtle rounded-xl">
                                    <Shield className="w-5 h-5 text-purple-700" />
                                    <div>
                                        <p className="text-muted text-xs">
                                            Role in Project
                                        </p>
                                        <span
                                            className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${
                                                selectedUser.role === "admin"
                                                    ? "bg-purple-50 text-purple-700 border border-purple-200"
                                                    : selectedUser.role ===
                                                        "project_admin"
                                                      ? "bg-accent-soft text-accent-ink border border-violet-200"
                                                      : "bg-line text-ink-soft"
                                            }`}
                                        >
                                            {selectedUser.role === "admin"
                                                ? "Admin"
                                                : selectedUser.role ===
                                                    "project_admin"
                                                  ? "Project Admin"
                                                  : "Member"}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Close Button */}
                        <button
                            onClick={() => {
                                setShowUserInfoModal(false);
                                setSelectedUser(null);
                            }}
                            className="w-full px-4 py-3 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                        >
                            Close
                        </button>
                    </div>
                )}
            </Modal>

            {/* Edit Role Modal */}
            <Modal
                isOpen={showEditRoleModal}
                onClose={() => {
                    setShowEditRoleModal(false);
                    setSelectedMember(null);
                }}
                title="Edit Member Role"
                size="sm"
            >
                {selectedMember && (
                    <div className="space-y-6">
                        {/* Member Info */}
                        <div className="flex items-center gap-4 p-4 bg-subtle rounded-xl">
                            {selectedMember.user?.avatar?.url ? (
                                <img
                                    src={selectedMember.user.avatar.url}
                                    alt={selectedMember.user.username}
                                    className="w-12 h-12 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center text-white text-lg font-bold">
                                    {selectedMember.user?.username?.[0]?.toUpperCase() ||
                                        "U"}
                                </div>
                            )}
                            <div>
                                <p className="text-ink font-medium">
                                    {selectedMember.user?.fullName ||
                                        selectedMember.user?.username ||
                                        "User"}
                                </p>
                                <p className="text-muted text-sm">
                                    @
                                    {selectedMember.user?.username || "unknown"}
                                </p>
                            </div>
                        </div>

                        {/* Role Selection */}
                        <div className="space-y-3">
                            <p
                                id="member-role-label"
                                className="block text-sm font-medium text-ink-soft"
                            >
                                Select Role
                            </p>
                            <div
                                role="group"
                                aria-labelledby="member-role-label"
                                className="space-y-2"
                            >
                                {[
                                    {
                                        value: "admin",
                                        label: "Admin",
                                        desc: "Full project access and management",
                                    },
                                    {
                                        value: "project_admin",
                                        label: "Project Admin",
                                        desc: "Can manage tasks and members",
                                    },
                                    {
                                        value: "member",
                                        label: "Member",
                                        desc: "Can view and work on assigned tasks",
                                    },
                                ].map((role) => (
                                    <button
                                        key={role.value}
                                        onClick={() =>
                                            handleUpdateMemberRole(
                                                selectedMember.user?._id,
                                                role.value,
                                            )
                                        }
                                        className={`w-full p-3 text-left rounded-xl border transition-all ${
                                            selectedMember.role === role.value
                                                ? "border-purple-500 bg-purple-50"
                                                : "border-line hover:border-line-strong hover:bg-subtle"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p
                                                    className={`font-medium ${
                                                        selectedMember.role ===
                                                        role.value
                                                            ? "text-purple-700"
                                                            : "text-ink"
                                                    }`}
                                                >
                                                    {role.label}
                                                </p>
                                                <p className="text-sm text-muted">
                                                    {role.desc}
                                                </p>
                                            </div>
                                            {selectedMember.role ===
                                                role.value && (
                                                <CheckCircle2 className="w-5 h-5 text-purple-700" />
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Cancel Button */}
                        <button
                            onClick={() => {
                                setShowEditRoleModal(false);
                                setSelectedMember(null);
                            }}
                            className="w-full px-4 py-3 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                        >
                            Cancel
                        </button>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default ProjectDetails;
