import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { projectsAPI } from "../../services/api";
import { ArrowLeft, Loader2, Calendar, Trash2, Edit3 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/useAuth";
import { getMyRole } from "../../utils/projectRole";
import { getErrorMessage } from "../../utils/apiError";

const EditProject = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        deadline: "",
        status: "pending",
    });

    const fetchProject = useCallback(async () => {
        try {
            const response = await projectsAPI.getOne(projectId);
            const projectData = response.data.data;
            // Only admins can edit; send others back instead of showing a
            // form the server would reject
            if (getMyRole(projectData, user?._id) !== "admin") {
                toast.error("Only admins can edit this project");
                navigate(`/projects/${projectId}`, { replace: true });
                return;
            }
            setFormData({
                name: projectData.name || "",
                description: projectData.description || "",
                deadline: projectData.deadline
                    ? projectData.deadline.split("T")[0]
                    : "",
                status: projectData.status || "pending",
            });
        } catch {
            toast.error("Failed to load project");
            navigate("/projects");
        } finally {
            setLoading(false);
        }
    }, [projectId, navigate, user?._id]);

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast.error("Project name is required");
            return;
        }

        setSaving(true);

        try {
            await projectsAPI.update(projectId, formData);
            toast.success("Project updated successfully");
            navigate(`/projects/${projectId}`);
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to update project"));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (
            !confirm(
                "Are you sure you want to delete this project? This action cannot be undone.",
            )
        ) {
            return;
        }

        try {
            await projectsAPI.delete(projectId);
            toast.success("Project deleted successfully");
            navigate("/projects");
        } catch {
            toast.error("Failed to delete project");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-accent-ink animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-muted hover:text-ink mb-6 transition-colors"
            >
                <ArrowLeft className="w-5 h-5" />
                Back
            </button>

            <div className="bg-surface rounded-2xl border border-line p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-accent-soft rounded-xl flex items-center justify-center">
                        <Edit3 className="w-5 h-5 text-accent-ink" />
                    </div>
                    <h1 className="text-2xl font-bold text-ink">
                        Edit Project
                    </h1>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label
                            htmlFor="name"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Project Name <span className="text-red-700">*</span>
                        </label>
                        <input
                            id="name"
                            name="name"
                            type="text"
                            value={formData.name}
                            onChange={handleChange}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            placeholder="Enter project name"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="description"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Description
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            rows={4}
                            value={formData.description}
                            onChange={handleChange}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all resize-none input-glow"
                            placeholder="Describe your project..."
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="deadline"
                                className="block text-sm font-medium text-ink-soft mb-2"
                            >
                                Deadline
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5" />
                                <input
                                    id="deadline"
                                    name="deadline"
                                    type="date"
                                    value={formData.deadline}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-3 bg-subtle border border-line rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="status"
                                className="block text-sm font-medium text-ink-soft mb-2"
                            >
                                Status
                            </label>
                            <select
                                id="status"
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all"
                            >
                                <option value="pending">Pending</option>
                                <option value="active">Active</option>
                                <option value="completed">Completed</option>
                                <option value="archived">Archived</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 pt-4">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="flex-1 px-4 py-3 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 flex items-center justify-center px-4 py-3 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </button>
                    </div>
                </form>

                {/* Danger Zone */}
                <div className="mt-8 pt-6 border-t border-line">
                    <h3 className="text-lg font-semibold text-red-700 mb-4">
                        Danger Zone
                    </h3>
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-ink font-medium">
                                    Delete this project
                                </p>
                                <p className="text-muted text-sm">
                                    Once you delete a project, there is no going
                                    back.
                                </p>
                            </div>
                            <button
                                onClick={handleDelete}
                                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditProject;
