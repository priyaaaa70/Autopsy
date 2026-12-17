import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { projectsAPI } from "../../services/api";
import { ArrowLeft, Loader2, Calendar, FolderPlus } from "lucide-react";
import toast from "react-hot-toast";
import { getErrorMessage } from "../../utils/apiError";

const CreateProject = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        deadline: "",
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast.error("Project name is required");
            return;
        }

        if (!formData.deadline) {
            toast.error("Project deadline is required");
            return;
        }

        setLoading(true);

        try {
            const response = await projectsAPI.create({
                name: formData.name.trim(),
                description: formData.description.trim(),
                deadline: formData.deadline,
            });

            toast.success("Project created successfully");
            navigate(`/projects/${response.data.data._id}`);
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to create project"));
        } finally {
            setLoading(false);
        }
    };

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
                        <FolderPlus className="w-5 h-5 text-accent-ink" />
                    </div>
                    <h1 className="text-2xl font-bold text-ink">
                        Create New Project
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

                    <div>
                        <label
                            htmlFor="deadline"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Deadline <span className="text-red-700">*</span>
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
                            disabled={loading}
                            className="flex-1 flex items-center justify-center px-4 py-3 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                "Create Project"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateProject;
