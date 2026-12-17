import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { projectsAPI, risksAPI } from "../services/api";
import {
    AlertTriangle,
    TrendingUp,
    Clock,
    CheckCircle2,
    Filter,
    Loader2,
    FolderKanban,
    AlertCircle,
    RefreshCw,
    Calendar,
} from "lucide-react";
import { format, subDays } from "date-fns";
import toast from "react-hot-toast";
import { usePolling } from "../hooks/usePolling";

const Risks = () => {
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState("");
    const [risks, setRisks] = useState([]);
    const [projectHealth, setProjectHealth] = useState(null);
    const [topRiskTasks, setTopRiskTasks] = useState([]);
    const [riskTimeline, setRiskTimeline] = useState([]);
    const [loading, setLoading] = useState(true);
    // Set when the project list fails to load, so the page does not
    // wrongly say "No Projects"
    const [loadError, setLoadError] = useState(null);
    const [loadingRisks, setLoadingRisks] = useState(false);

    // `background` is set by polling: no spinner and no error toast
    const fetchRiskData = useCallback(
        async ({ background = false } = {}) => {
            if (!selectedProject) return;
            if (!background) setLoadingRisks(true);
            try {
                const [risksRes, healthRes, topTasksRes, timelineRes] =
                    await Promise.all([
                        risksAPI.getProjectRisks(selectedProject),
                        risksAPI.getProjectHealth(selectedProject),
                        risksAPI.getTopRiskTasks(selectedProject, 5),
                        risksAPI.getTimeline(selectedProject, {
                            from: subDays(new Date(), 30).toISOString(),
                        }),
                    ]);

                setRisks(risksRes.data.data.risks || []);
                setProjectHealth(healthRes.data.data);
                setTopRiskTasks(topTasksRes.data.data.topTasks || []);
                setRiskTimeline(timelineRes.data.data.timeline || []);
            } catch (error) {
                if (!background) {
                    toast.error(
                        error.response?.data?.message ||
                            "Failed to load risk data",
                    );
                }
            } finally {
                if (!background) setLoadingRisks(false);
            }
        },
        [selectedProject],
    );

    usePolling(() => fetchRiskData({ background: true }), 30000);

    useEffect(() => {
        fetchProjects();
    }, []);

    useEffect(() => {
        if (selectedProject) {
            fetchRiskData();
        }
    }, [selectedProject, fetchRiskData]);

    const fetchProjects = async () => {
        setLoadError(null);
        try {
            const response = await projectsAPI.getAll();
            const projectList = response.data.data.projects || [];
            setProjects(projectList);
            if (projectList.length > 0) {
                setSelectedProject(projectList[0]._id);
            }
        } catch (error) {
            setLoadError(
                error.response?.data?.message || "Failed to load projects",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResolveRisk = async (riskId) => {
        try {
            await risksAPI.resolveRisk(riskId);
            toast.success("Risk marked as resolved");
            fetchRiskData();
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to resolve risk",
            );
        }
    };

    const getRiskTypeColor = (type) => {
        switch (type) {
            case "STAGNATION":
                return "bg-yellow-50 text-yellow-700 border-yellow-200";
            case "FAKE_PROGRESS":
                return "bg-red-50 text-red-700 border-red-200";
            case "STATUS_FLAPPING":
                return "bg-orange-50 text-orange-700 border-orange-200";
            case "OVERDUE":
                return "bg-purple-50 text-purple-700 border-purple-200";
            default:
                return "bg-subtle text-muted border-line-strong";
        }
    };

    const getRiskTypeLabel = (type) => {
        switch (type) {
            case "STAGNATION":
                return "Stagnation";
            case "FAKE_PROGRESS":
                return "Fake Progress";
            case "STATUS_FLAPPING":
                return "Status Flapping";
            case "OVERDUE":
                return "Overdue";
            default:
                return type;
        }
    };

    const getSeverityColor = (severity) => {
        if (severity >= 4) return "text-red-700";
        if (severity >= 3) return "text-orange-700";
        if (severity >= 2) return "text-yellow-700";
        return "text-green-700";
    };

    const getRiskScoreColor = (score) => {
        if (score > 80) return "text-red-700";
        if (score > 50) return "text-yellow-700";
        return "text-green-700";
    };

    const getRiskScoreBgColor = (score) => {
        if (score > 80) return "bg-red-500";
        if (score > 50) return "bg-yellow-500";
        return "bg-green-500";
    };

    const openRisks = risks.filter((r) => r.status === "open");
    const resolvedRisks = risks.filter((r) => r.status === "resolved");

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-accent-ink animate-spin" />
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="text-center py-16">
                <AlertTriangle className="w-12 h-12 text-red-700 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-ink mb-2">
                    Could not load projects
                </h2>
                <p className="text-muted mb-4">{loadError}</p>
                <button
                    onClick={() => {
                        setLoading(true);
                        fetchProjects();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                >
                    <RefreshCw className="w-4 h-4" />
                    Try again
                </button>
            </div>
        );
    }

    if (projects.length === 0) {
        return (
            <div className="text-center py-16">
                <AlertTriangle className="w-12 h-12 text-muted mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-ink mb-2">
                    No Projects
                </h2>
                <p className="text-muted mb-4">
                    Create a project first to monitor risks
                </p>
                <Link
                    to="/projects/new"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                >
                    Create Project
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-ink">
                        Risk Monitor
                    </h1>
                    <p className="text-muted mt-1">
                        Track and manage project risks
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Filter className="text-muted w-5 h-5" />
                        <select
                            aria-label="Project"
                            value={selectedProject}
                            onChange={(e) => setSelectedProject(e.target.value)}
                            className="bg-surface border border-line rounded-xl px-4 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-all"
                        >
                            {projects.map((project) => (
                                <option key={project._id} value={project._id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={() => fetchRiskData()}
                        disabled={loadingRisks}
                        className="flex items-center gap-2 px-4 py-2.5 bg-subtle hover:bg-line text-ink rounded-xl transition-all border border-line"
                    >
                        {loadingRisks ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <RefreshCw className="w-4 h-4" />
                        )}
                        Refresh
                    </button>
                </div>
            </div>

            {loadingRisks ? (
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 text-accent-ink animate-spin" />
                </div>
            ) : (
                <>
                    {/* Stats */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                        <div className="bg-surface rounded-2xl p-6 border border-line card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted text-sm">
                                        Risk score
                                    </p>
                                    <p
                                        className={`text-3xl font-bold mt-1 ${getRiskScoreColor(
                                            projectHealth?.riskScore || 0,
                                        )}`}
                                    >
                                        {projectHealth?.riskScore ?? "N/A"}
                                        <span className="text-base font-medium text-muted">
                                            {" "}
                                            / 100
                                        </span>
                                    </p>
                                </div>
                                <div
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                        projectHealth?.riskScore > 50
                                            ? "bg-red-50"
                                            : "bg-green-50"
                                    }`}
                                >
                                    <TrendingUp
                                        className={`w-6 h-6 ${getRiskScoreColor(
                                            projectHealth?.riskScore || 0,
                                        )}`}
                                    />
                                </div>
                            </div>
                            {projectHealth?.riskScore !== undefined && (
                                <div className="mt-4">
                                    <div className="w-full h-2 bg-subtle rounded-full overflow-hidden">
                                        <div
                                            className={`h-full ${getRiskScoreBgColor(
                                                projectHealth.riskScore,
                                            )} transition-all`}
                                            style={{
                                                width: `${projectHealth.riskScore}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-surface rounded-2xl p-6 border border-line card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted text-sm">
                                        Open Risks
                                    </p>
                                    <p className="text-3xl font-bold text-ink mt-1">
                                        {openRisks.length}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
                                    <AlertTriangle className="w-6 h-6 text-red-700" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-surface rounded-2xl p-6 border border-line card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted text-sm">
                                        Resolved
                                    </p>
                                    <p className="text-3xl font-bold text-ink mt-1">
                                        {resolvedRisks.length}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                                    <CheckCircle2 className="w-6 h-6 text-green-700" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-surface rounded-2xl p-6 border border-line card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted text-sm">
                                        At-Risk Tasks
                                    </p>
                                    <p className="text-3xl font-bold text-ink mt-1">
                                        {topRiskTasks.length}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                                    <Clock className="w-6 h-6 text-orange-700" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Insight Message */}
                    {projectHealth?.insightMessage && (
                        <div
                            className={`rounded-xl p-4 border ${
                                projectHealth.riskScore > 80
                                    ? "bg-red-50 border-red-200"
                                    : projectHealth.riskScore > 50
                                      ? "bg-yellow-50 border-yellow-200"
                                      : "bg-green-50 border-green-200"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <AlertCircle
                                    className={`w-5 h-5 ${getRiskScoreColor(
                                        projectHealth.riskScore,
                                    )}`}
                                />
                                <p
                                    className={`font-medium ${getRiskScoreColor(
                                        projectHealth.riskScore,
                                    )}`}
                                >
                                    {projectHealth.insightMessage}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Risk Timeline */}
                    {riskTimeline.length > 0 && (
                        <div className="bg-surface rounded-2xl border border-line p-5">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                                    <Calendar className="w-4 h-4 text-accent-ink" />
                                </div>
                                <h2 className="text-lg font-semibold text-ink">
                                    Risk Timeline (Last 30 Days)
                                </h2>
                            </div>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {riskTimeline
                                    .slice(0, 20)
                                    .map((event, index) => (
                                        <div
                                            key={event._id || index}
                                            className="flex items-start gap-3 p-3 bg-subtle rounded-xl"
                                        >
                                            <div
                                                className={`mt-1 w-2 h-2 rounded-full ${
                                                    event.severity >= 4
                                                        ? "bg-red-400"
                                                        : event.severity >= 3
                                                          ? "bg-orange-400"
                                                          : event.severity >= 2
                                                            ? "bg-yellow-400"
                                                            : "bg-green-400"
                                                }`}
                                            />
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span
                                                        className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getRiskTypeColor(event.type)}`}
                                                    >
                                                        {getRiskTypeLabel(
                                                            event.type,
                                                        )}
                                                    </span>
                                                    <span className="text-muted text-xs">
                                                        {format(
                                                            new Date(
                                                                event.createdAt,
                                                            ),
                                                            "MMM d, h:mm a",
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="text-ink-soft text-sm">
                                                    {event.message}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                            {riskTimeline.length > 20 && (
                                <p className="text-muted text-sm text-center mt-3">
                                    Showing 20 of {riskTimeline.length} events
                                </p>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Risk Signals */}
                        <div className="bg-surface rounded-2xl border border-line">
                            <div className="p-5 border-b border-line">
                                <h2 className="text-lg font-semibold text-ink">
                                    Risk Signals
                                </h2>
                            </div>
                            <div className="max-h-96 overflow-y-auto">
                                {openRisks.length === 0 ? (
                                    <div className="p-8 text-center">
                                        <CheckCircle2 className="w-10 h-10 text-green-700 mx-auto mb-3" />
                                        <p className="text-muted">
                                            No open risks
                                        </p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-line">
                                        {openRisks.map((risk) => (
                                            <div key={risk._id} className="p-4">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span
                                                                className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getRiskTypeColor(
                                                                    risk.type,
                                                                )}`}
                                                            >
                                                                {getRiskTypeLabel(
                                                                    risk.type,
                                                                )}
                                                            </span>
                                                            <span
                                                                className={`text-sm font-medium ${getSeverityColor(
                                                                    risk.severity,
                                                                )}`}
                                                            >
                                                                Severity:{" "}
                                                                {risk.severity}
                                                                /5
                                                            </span>
                                                        </div>
                                                        <p className="text-ink-soft text-sm">
                                                            {risk.message}
                                                        </p>
                                                        <p className="text-muted text-xs mt-2">
                                                            {format(
                                                                new Date(
                                                                    risk.createdAt,
                                                                ),
                                                                "MMM d, yyyy h:mm a",
                                                            )}
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() =>
                                                            handleResolveRisk(
                                                                risk._id,
                                                            )
                                                        }
                                                        className="px-3 py-2.5 sm:py-1.5 bg-green-50 hover:bg-green-100 text-green-700 text-xs rounded-xl transition-colors border border-green-200"
                                                    >
                                                        Resolve
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Top Risk Tasks */}
                        <div className="bg-surface rounded-2xl border border-line">
                            <div className="p-5 border-b border-line">
                                <h2 className="text-lg font-semibold text-ink">
                                    Top At-Risk Tasks
                                </h2>
                            </div>
                            <div className="max-h-96 overflow-y-auto">
                                {topRiskTasks.length === 0 ? (
                                    <div className="p-8 text-center">
                                        <FolderKanban className="w-10 h-10 text-muted mx-auto mb-3" />
                                        <p className="text-muted">
                                            No at-risk tasks
                                        </p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-line">
                                        {topRiskTasks.map(
                                            (
                                                { task, cumulativeRisk },
                                                index,
                                            ) => (
                                                <div
                                                    key={task._id}
                                                    className="p-4"
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <div
                                                            className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold ${
                                                                index === 0
                                                                    ? "bg-red-600 text-white"
                                                                    : index ===
                                                                        1
                                                                      ? "bg-orange-400 text-ink"
                                                                      : "bg-yellow-500 text-ink"
                                                            }`}
                                                        >
                                                            {index + 1}
                                                        </div>
                                                        <div className="flex-1">
                                                            <Link
                                                                to={`/projects/${selectedProject}`}
                                                                className="inline-block py-1 text-ink font-medium hover:text-accent transition-colors"
                                                            >
                                                                {task.title}
                                                            </Link>
                                                            <div className="flex items-center gap-3 mt-1">
                                                                <span
                                                                    className={`text-sm ${getSeverityColor(
                                                                        Math.min(
                                                                            cumulativeRisk,
                                                                            5,
                                                                        ),
                                                                    )}`}
                                                                >
                                                                    Combined
                                                                    severity:{" "}
                                                                    {
                                                                        cumulativeRisk
                                                                    }
                                                                </span>
                                                                <span className="text-muted text-sm">
                                                                    Status:{" "}
                                                                    {
                                                                        task.status
                                                                    }
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Type Breakdown */}
                    {projectHealth?.typeBreakdown &&
                        Object.keys(projectHealth.typeBreakdown).length > 0 && (
                            <div className="bg-surface rounded-2xl border border-line p-5">
                                <h2 className="text-lg font-semibold text-ink mb-4">
                                    Risk Type Breakdown
                                </h2>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {Object.entries(
                                        projectHealth.typeBreakdown,
                                    ).map(([type, count]) => (
                                        <div
                                            key={type}
                                            className="bg-subtle rounded-xl p-4 text-center card-hover"
                                        >
                                            <p className="text-2xl font-bold text-ink">
                                                {count}
                                            </p>
                                            <p className="text-muted text-sm mt-1">
                                                {getRiskTypeLabel(type)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                </>
            )}
        </div>
    );
};

export default Risks;
