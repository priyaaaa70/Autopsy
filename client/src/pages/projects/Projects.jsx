import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { projectsAPI } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import { getMyRole } from "../../utils/projectRole";
import { usePolling } from "../../hooks/usePolling";
import {
    Plus,
    Search,
    Filter,
    FolderKanban,
    Calendar,
    Users,
    MoreVertical,
    Loader2,
    Trash2,
    Edit,
} from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";

const Projects = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [openMenu, setOpenMenu] = useState(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    useEffect(() => {
        fetchProjects();
    }, []);

    // `background` is set by polling: no error toast for a network blip
    const fetchProjects = async ({ background = false } = {}) => {
        try {
            const response = await projectsAPI.getAll();
            setProjects(response.data.data.projects || []);
        } catch {
            if (!background) toast.error("Failed to fetch projects");
        } finally {
            setLoading(false);
        }
    };

    // Picks up projects you were added to, and renames or deletions
    usePolling(() => fetchProjects({ background: true }), 60000);

    const handleDeleteProject = async (projectId) => {
        if (!confirm("Are you sure you want to delete this project?")) return;

        try {
            await projectsAPI.delete(projectId);
            toast.success("Project deleted successfully");
            fetchProjects();
        } catch {
            toast.error("Failed to delete project");
        }
        setOpenMenu(null);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case "active":
                return "bg-green-50 text-green-700 border-green-200";
            case "completed":
                return "bg-accent-soft text-accent-ink border-violet-200";
            case "pending":
                return "bg-yellow-50 text-yellow-700 border-yellow-200";
            case "archived":
                return "bg-subtle text-muted border-line-strong";
            default:
                return "bg-subtle text-muted border-line-strong";
        }
    };

    const filteredProjects = projects.filter((project) => {
        const matchesSearch = project.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase());
        const matchesStatus =
            statusFilter === "all" || project.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-accent-ink animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-ink">Projects</h1>
                    <p className="text-muted mt-1">
                        Manage and organize your projects
                    </p>
                </div>
                <Link
                    to="/projects/new"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                >
                    <Plus className="w-5 h-5" />
                    New Project
                </Link>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5" />
                    <input
                        type="text"
                        aria-label="Search projects"
                        placeholder="Search projects..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 bg-surface border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter className="text-muted w-5 h-5" />
                    <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-surface border border-line rounded-xl px-4 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-all"
                    >
                        <option value="all">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>
            </div>

            {/* Projects Grid */}
            {filteredProjects.length === 0 ? (
                <div className="bg-surface rounded-2xl border border-line p-12 text-center">
                    <FolderKanban className="w-12 h-12 text-muted mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-ink mb-2">
                        {searchQuery || statusFilter !== "all"
                            ? "No projects found"
                            : "No projects yet"}
                    </h3>
                    <p className="text-muted mb-4">
                        {searchQuery || statusFilter !== "all"
                            ? "Try adjusting your filters"
                            : "Create your first project to get started"}
                    </p>
                    {!searchQuery && statusFilter === "all" && (
                        <Link
                            to="/projects/new"
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                        >
                            <Plus className="w-4 h-4" />
                            Create Project
                        </Link>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredProjects.map((project) => (
                        <div
                            key={project._id}
                            className="bg-surface rounded-2xl border border-line hover:border-line-strong transition-all card-hover overflow-hidden"
                        >
                            <div className="p-5">
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-accent-soft rounded-xl flex items-center justify-center">
                                            <FolderKanban className="w-5 h-5 text-accent-ink" />
                                        </div>
                                        <div>
                                            <Link
                                                to={`/projects/${project._id}`}
                                                className="inline-block py-1 text-ink font-semibold hover:text-accent transition-colors"
                                            >
                                                {project.name}
                                            </Link>
                                            <span
                                                className={`ml-2 px-2 py-0.5 text-xs font-medium rounded-full border ${getStatusColor(
                                                    project.status,
                                                )}`}
                                            >
                                                {project.status}
                                            </span>
                                        </div>
                                    </div>
                                    {/* Edit and Delete are admin-only, so
                                        the menu is hidden for other roles */}
                                    {getMyRole(project, user?._id) ===
                                        "admin" && (
                                        <div className="relative">
                                            <button
                                                onClick={() =>
                                                    setOpenMenu(
                                                        openMenu === project._id
                                                            ? null
                                                            : project._id,
                                                    )
                                                }
                                                aria-label={`Actions for ${project.name}`}
                                                aria-haspopup="menu"
                                                aria-expanded={
                                                    openMenu === project._id
                                                }
                                                className="p-2.5 sm:p-1.5 text-muted hover:text-ink hover:bg-subtle rounded-lg transition-colors"
                                            >
                                                <MoreVertical
                                                    className="w-5 h-5"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                            {openMenu === project._id && (
                                                <>
                                                    <div
                                                        className="fixed inset-0 z-10"
                                                        onClick={() =>
                                                            setOpenMenu(null)
                                                        }
                                                    />
                                                    <div className="absolute right-0 top-8 w-40 bg-subtle rounded-xl shadow-xl z-20 py-1 border border-line">
                                                        <button
                                                            onClick={() => {
                                                                navigate(
                                                                    `/projects/${project._id}/edit`,
                                                                );
                                                                setOpenMenu(
                                                                    null,
                                                                );
                                                            }}
                                                            className="flex items-center gap-2 w-full px-3 py-2 text-ink-soft hover:bg-line hover:text-ink transition-colors"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                handleDeleteProject(
                                                                    project._id,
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

                                <p className="text-muted text-sm mb-4 line-clamp-2">
                                    {project.description || "No description"}
                                </p>

                                <div className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2 text-muted">
                                        <Calendar className="w-4 h-4" />
                                        <span>
                                            {project.deadline
                                                ? format(
                                                      new Date(
                                                          project.deadline,
                                                      ),
                                                      "MMM d, yyyy",
                                                  )
                                                : "No deadline"}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-muted">
                                        <Users className="w-4 h-4" />
                                        <span>
                                            {project.members?.length || 1}{" "}
                                            members
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <Link
                                to={`/projects/${project._id}`}
                                className="block px-5 py-3 bg-subtle text-center text-accent-ink hover:text-accent text-sm font-medium transition-colors"
                            >
                                View Project
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Projects;
