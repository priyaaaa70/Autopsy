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

    const fetchRiskData = useCallback(async () => {
        if (!selectedProject) return;
        setLoadingRisks(true);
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
            toast.error(
                error.response?.data?.message || "Failed to load risk data",
            );
        } finally {
            setLoadingRisks(false);
        }
    }, [selectedProject]);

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
                return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
            case "FAKE_PROGRESS":
                return "bg-red-500/20 text-red-400 border-red-500/30";
            case "STATUS_FLAPPING":
                return "bg-orange-500/20 text-orange-400 border-orange-500/30";
            case "OVERDUE":
                return "bg-purple-500/20 text-purple-400 border-purple-500/30";
            default:
                return "bg-gray-500/20 text-gray-400 border-gray-500/30";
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
        if (severity >= 4) return "text-red-400";
        if (severity >= 3) return "text-orange-400";
        if (severity >= 2) return "text-yellow-400";
        return "text-green-400";
    };

    const getRiskScoreColor = (score) => {
        if (score > 80) return "text-red-400";
        if (score > 50) return "text-yellow-400";
        return "text-green-400";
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
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="text-center py-16">
                <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-white mb-2">
                    Could not load projects
                </h2>
                <p className="text-slate-400 mb-4">{loadError}</p>
                <button
                    onClick={() => {
                        setLoading(true);
                        fetchProjects();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-700/50 hover:bg-slate-600/50 text-white rounded-xl transition-all border border-slate-600/50"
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
                <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-white mb-2">
                    No Projects
                </h2>
                <p className="text-slate-400 mb-4">
                    Create a project first to monitor risks
                </p>
                <Link
                    to="/projects/new"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-xl transition-all shadow-lg shadow-blue-500/20"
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
                    <h1 className="text-3xl font-bold text-white">
                        Risk Monitor
                    </h1>
                    <p className="text-slate-400 mt-1">
                        Track and manage project risks
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Filter className="text-slate-400 w-5 h-5" />
                        <select
                            value={selectedProject}
                            onChange={(e) => setSelectedProject(e.target.value)}
                            className="bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                        >
                            {projects.map((project) => (
                                <option key={project._id} value={project._id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={fetchRiskData}
                        disabled={loadingRisks}
                        className="flex items-center gap-2 px-4 py-2.5 bg-slate-700/50 hover:bg-slate-600/50 text-white rounded-xl transition-all border border-slate-600/50"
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
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                </div>
            ) : (
                <>
                    {/* Stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-slate-400 text-sm">
                                        Risk Score
                                    </p>
                                    <p
                                        className={`text-3xl font-bold mt-1 ${getRiskScoreColor(
                                            projectHealth?.riskScore ||
                                                0,
                                        )}`}
                                    >
                                        {projectHealth?.riskScore ??
                                            "N/A"}
                                        %
                                    </p>
                                </div>
                                <div
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                        projectHealth?.riskScore > 50
                                            ? "bg-red-500/20"
                                            : "bg-green-500/20"
                                    }`}
                                >
                                    <TrendingUp
                                        className={`w-6 h-6 ${getRiskScoreColor(
                                            projectHealth?.riskScore ||
                                                0,
                                        )}`}
                                    />
                                </div>
                            </div>
                            {projectHealth?.riskScore !==
                                undefined && (
                                <div className="mt-4">
                                    <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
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

                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-slate-400 text-sm">
                                        Open Risks
                                    </p>
                                    <p className="text-3xl font-bold text-white mt-1">
                                        {openRisks.length}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                                    <AlertTriangle className="w-6 h-6 text-red-400" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-slate-400 text-sm">
                                        Resolved
                                    </p>
                                    <p className="text-3xl font-bold text-white mt-1">
                                        {resolvedRisks.length}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                                    <CheckCircle2 className="w-6 h-6 text-green-400" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50 card-hover">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-slate-400 text-sm">
                                        At-Risk Tasks
                                    </p>
                                    <p className="text-3xl font-bold text-white mt-1">
                                        {topRiskTasks.length}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                                    <Clock className="w-6 h-6 text-orange-400" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Insight Message */}
                    {projectHealth?.insightMessage && (
                        <div
                            className={`rounded-xl p-4 border ${
                                projectHealth.riskScore > 80
                                    ? "bg-red-500/10 border-red-500/30"
                                    : projectHealth.riskScore > 50
                                      ? "bg-yellow-500/10 border-yellow-500/30"
                                      : "bg-green-500/10 border-green-500/30"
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
                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-5">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                    <Calendar className="w-4 h-4 text-blue-400" />
                                </div>
                                <h2 className="text-lg font-semibold text-white">
                                    Risk Timeline (Last 30 Days)
                                </h2>
                            </div>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {riskTimeline
                                    .slice(0, 20)
                                    .map((event, index) => (
                                        <div
                                            key={event._id || index}
                                            className="flex items-start gap-3 p-3 bg-slate-700/30 rounded-xl"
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
                                                    <span className="text-slate-500 text-xs">
                                                        {format(
                                                            new Date(
                                                                event.createdAt,
                                                            ),
                                                            "MMM d, h:mm a",
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="text-slate-300 text-sm">
                                                    {event.message}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                            {riskTimeline.length > 20 && (
                                <p className="text-slate-500 text-sm text-center mt-3">
                                    Showing 20 of {riskTimeline.length} events
                                </p>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Risk Signals */}
                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50">
                            <div className="p-5 border-b border-slate-700/50">
                                <h2 className="text-lg font-semibold text-white">
                                    Risk Signals
                                </h2>
                            </div>
                            <div className="max-h-96 overflow-y-auto">
                                {openRisks.length === 0 ? (
                                    <div className="p-8 text-center">
                                        <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-3" />
                                        <p className="text-slate-400">
                                            No open risks
                                        </p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-700/50">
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
                                                        <p className="text-slate-300 text-sm">
                                                            {risk.message}
                                                        </p>
                                                        <p className="text-slate-500 text-xs mt-2">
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
                                                        className="px-3 py-1.5 bg-green-600/20 hover:bg-green-600/30 text-green-400 text-xs rounded-xl transition-colors border border-green-500/30"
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
                        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50">
                            <div className="p-5 border-b border-slate-700/50">
                                <h2 className="text-lg font-semibold text-white">
                                    Top At-Risk Tasks
                                </h2>
                            </div>
                            <div className="max-h-96 overflow-y-auto">
                                {topRiskTasks.length === 0 ? (
                                    <div className="p-8 text-center">
                                        <FolderKanban className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                                        <p className="text-slate-400">
                                            No at-risk tasks
                                        </p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-700/50">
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
                                                                    ? "bg-red-500 text-white"
                                                                    : index ===
                                                                        1
                                                                      ? "bg-orange-500 text-white"
                                                                      : "bg-yellow-500 text-gray-900"
                                                            }`}
                                                        >
                                                            {index + 1}
                                                        </div>
                                                        <div className="flex-1">
                                                            <Link
                                                                to={`/projects/${selectedProject}`}
                                                                className="text-white font-medium hover:text-blue-400 transition-colors"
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
                                                                    Risk Score:{" "}
                                                                    {
                                                                        cumulativeRisk
                                                                    }
                                                                </span>
                                                                <span className="text-slate-500 text-sm">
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
                            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-5">
                                <h2 className="text-lg font-semibold text-white mb-4">
                                    Risk Type Breakdown
                                </h2>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {Object.entries(
                                        projectHealth.typeBreakdown,
                                    ).map(([type, count]) => (
                                        <div
                                            key={type}
                                            className="bg-slate-700/30 rounded-xl p-4 text-center card-hover"
                                        >
                                            <p className="text-2xl font-bold text-white">
                                                {count}
                                            </p>
                                            <p className="text-slate-400 text-sm mt-1">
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
