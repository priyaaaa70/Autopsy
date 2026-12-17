import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
    FolderOpen,
    CircleCheck,
    TriangleAlert,
    Users,
    ArrowRight,
    ChevronRight,
    Radar,
    CirclePause,
    ChevronDown,
    RefreshCw,
    CalendarDays,
    Loader2,
    Plus,
    Hourglass,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { projectsAPI, risksAPI, tasksAPI } from "../services/api";
import { usePolling } from "../hooks/usePolling";

// Same thresholds the API uses for its health message
const riskLevel = (score) => {
    if (score > 80)
        return {
            label: "High risk",
            pill: "bg-red-50 text-red-700",
            bar: "bg-red-500",
        };
    if (score > 50)
        return {
            label: "Moderate",
            pill: "bg-orange-50 text-orange-700",
            bar: "bg-orange-400",
        };
    if (score > 30)
        return {
            label: "Minor",
            pill: "bg-amber-50 text-amber-700",
            bar: "bg-amber-400",
        };
    return {
        label: "Healthy",
        pill: "bg-green-50 text-green-700",
        bar: "bg-green-500",
    };
};

const RISK_TYPES = {
    STAGNATION: {
        label: "Stagnation",
        color: "var(--color-risk-stagnation)",
        icon: CirclePause,
        tile: "bg-rose-50 text-rose-600",
    },
    OVERDUE: {
        label: "Overdue",
        color: "var(--color-risk-overdue)",
        icon: Hourglass,
        tile: "bg-orange-50 text-orange-600",
    },
    STATUS_FLAPPING: {
        label: "Status Flapping",
        color: "var(--color-risk-flapping)",
        icon: RefreshCw,
        tile: "bg-violet-50 text-violet-600",
    },
};

const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
};

const card = "bg-surface rounded-3xl border border-line shadow-card";
const link =
    "inline-flex items-center gap-1 py-1 text-sm font-semibold text-accent-ink hover:text-accent";

// Ring chart of open risks by type
const Donut = ({ segments, total }) => {
    const r = 52;
    const c = 2 * Math.PI * r;
    const shown = segments.filter((s) => s.count > 0);
    const gap = shown.length > 1 ? 3 : 0;
    // Arc length and start position of each segment, computed up front
    const arcs = shown.map((s, i) => {
        const len = (c * s.count) / total;
        const start = shown
            .slice(0, i)
            .reduce((sum, prev) => sum + (c * prev.count) / total, 0);
        return { ...s, len, start };
    });
    return (
        <div className="relative w-36 h-36 shrink-0">
            <svg
                viewBox="0 0 140 140"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
            >
                <circle
                    cx="70"
                    cy="70"
                    r={r}
                    fill="none"
                    stroke="var(--color-subtle)"
                    strokeWidth="18"
                />
                {arcs.map((s) => (
                    <circle
                        key={s.key}
                        cx="70"
                        cy="70"
                        r={r}
                        fill="none"
                        stroke={s.color}
                        strokeWidth="18"
                        strokeDasharray={`${Math.max(s.len - gap, 0.01)} ${c}`}
                        strokeDashoffset={-s.start}
                    />
                ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="num text-4xl font-extrabold text-ink leading-none">
                    {total}
                </span>
                <span className="text-sm text-ink-soft mt-1">
                    {total === 1 ? "Risk" : "Risks"}
                </span>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { user } = useAuth();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [boardProjectId, setBoardProjectId] = useState("");

    // `background` is set by polling: keep the current view and any error
    // message instead of showing the loading state
    const load = useCallback(async ({ background = false } = {}) => {
        if (!background) {
            setLoading(true);
            setError(null);
        }
        try {
            const projects =
                (await projectsAPI.getAll()).data.data.projects || [];
            const details = await Promise.all(
                projects.map(async (project) => {
                    // Health first: it runs the risk re-check, so the risk list read next is current
                    const health = await risksAPI
                        .getProjectHealth(project._id)
                        .then((r) => r.data.data)
                        .catch(() => null);
                    const [tasks, risks] = await Promise.all([
                        tasksAPI
                            .getAll(project._id)
                            .then((r) => r.data.data.tasks || [])
                            .catch(() => []),
                        risksAPI
                            .getProjectRisks(project._id)
                            .then((r) => r.data.data.risks || [])
                            .catch(() => []),
                    ]);
                    return {
                        project,
                        health,
                        tasks,
                        openRisks: risks.filter((r) => r.status === "open"),
                    };
                }),
            );
            setData(details);
            setError(null);
        } catch (err) {
            if (!background) {
                setError(
                    err.response?.data?.message ||
                        "Could not load your projects",
                );
            }
        } finally {
            setLoading(false);
        }
    }, []);

    // Slower than the project page: each refresh costs 3 requests per project
    usePolling(() => load({ background: true }), 60000);

    useEffect(() => {
        load();
    }, [load]);

    const summary = useMemo(() => {
        const byRisk = [...data].sort(
            (a, b) => (b.health?.riskScore ?? 0) - (a.health?.riskScore ?? 0),
        );
        const openRisks = data.flatMap((d) =>
            d.openRisks.map((r) => ({ ...r, project: d.project })),
        );
        const members = new Set(
            data.flatMap((d) =>
                (d.project.members || []).map((m) =>
                    String(m.user?._id || m.user),
                ),
            ),
        );
        const atRiskTasks = new Set(
            openRisks.filter((r) => r.task).map((r) => String(r.task)),
        );
        return {
            byRisk,
            openRisks,
            openProjects: data.filter(
                (d) => !["completed", "archived"].includes(d.project.status),
            ).length,
            totalTasks: data.reduce((n, d) => n + d.tasks.length, 0),
            atRisk: atRiskTasks.size,
            team: members.size,
            projectsWithRisks: data.filter((d) => d.openRisks.length > 0)
                .length,
            alerts: [...openRisks]
                .sort(
                    (a, b) =>
                        b.severity - a.severity ||
                        new Date(b.createdAt) - new Date(a.createdAt),
                )
                .slice(0, 3),
            breakdown: Object.entries(RISK_TYPES).map(([key, t]) => ({
                key,
                ...t,
                count: openRisks.filter((r) => r.type === key).length,
            })),
        };
    }, [data]);

    const board =
        data.find((d) => d.project._id === boardProjectId) || summary.byRisk[0];
    const firstName =
        user?.fullName?.split(" ")[0] || user?.username || "there";
    const n = summary.openRisks.length;
    const p = summary.projectsWithRisks;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2
                    className="w-8 h-8 text-accent animate-spin"
                    aria-label="Loading dashboard"
                />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Greeting + live risk callout */}
            <header className="relative flex flex-col xl:flex-row xl:items-start justify-between gap-6 min-h-[8rem]">
                <div className="pt-2">
                    <h1 className="text-4xl sm:text-[2.75rem] font-extrabold text-ink leading-tight">
                        {greeting()}, {firstName}!
                    </h1>
                    <p className="mt-2 text-lg text-ink-soft">
                        Here&apos;s what&apos;s happening across your projects.
                    </p>
                </div>

                {data.length > 0 && (
                    <div className="relative xl:w-[26rem] xl:mr-16">
                        <div
                            aria-hidden="true"
                            className="hidden xl:block absolute -top-4 -left-12 w-40 h-40 rounded-full opacity-90"
                            style={{
                                background:
                                    "conic-gradient(from 210deg, #c4b5fd, #f0abfc, #a78bfa, #8b5cf6, #c4b5fd)",
                                mask: "radial-gradient(circle, transparent 47%, #000 48%)",
                                WebkitMask:
                                    "radial-gradient(circle, transparent 47%, #000 48%)",
                                filter: "drop-shadow(0 18px 24px rgb(124 58 237 / 0.25))",
                            }}
                        />
                        <Link
                            to="/risks"
                            className="relative flex items-center gap-4 p-5 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-raised xl:rotate-[3deg] hover:rotate-0 transition-transform group"
                        >
                            <Radar
                                className="w-8 h-8 text-accent shrink-0"
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                            <span className="flex-1">
                                <span className="block text-lg font-extrabold text-ink">
                                    Risk Monitor
                                </span>
                                <span className="block text-ink-soft leading-snug text-pretty">
                                    {n === 0
                                        ? "No open risks right now."
                                        : `Detected ${n} open ${n === 1 ? "risk" : "risks"} across ${p} ${p === 1 ? "project" : "projects"}.`}
                                </span>
                            </span>
                            <span className="w-11 h-11 shrink-0 rounded-2xl bg-violet-200 text-accent-ink flex items-center justify-center group-hover:bg-accent group-hover:text-white transition-colors">
                                <ArrowRight
                                    className="w-5 h-5"
                                    aria-hidden="true"
                                />
                            </span>
                        </Link>
                    </div>
                )}

                <Link
                    to="/settings"
                    aria-label="Your account settings"
                    className="hidden xl:flex absolute right-0 top-0 w-11 h-11 rounded-full bg-violet-200 text-accent-ink font-bold items-center justify-center hover:bg-violet-300 transition-colors"
                >
                    {firstName[0]?.toUpperCase()}
                </Link>
            </header>

            {error && (
                <div
                    role="alert"
                    className={`${card} p-6 flex flex-wrap items-center justify-between gap-4`}
                >
                    <p className="text-ink-soft">{error}</p>
                    <button
                        type="button"
                        onClick={() => load()}
                        className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition-colors"
                    >
                        Try again
                    </button>
                </div>
            )}

            {!error && data.length === 0 && (
                <div className={`${card} p-10 text-center`}>
                    <FolderOpen
                        className="w-10 h-10 text-accent mx-auto mb-4"
                        strokeWidth={1.6}
                        aria-hidden="true"
                    />
                    <h2 className="text-2xl font-extrabold text-ink">
                        Start your first project
                    </h2>
                    <p className="mt-2 text-ink-soft max-w-md mx-auto">
                        Add a project and its tasks; Autopsy starts watching for
                        stalled, unstable and overdue work straight away.
                    </p>
                    <Link
                        to="/projects/new"
                        className="inline-flex items-center gap-2 mt-6 px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition-colors"
                    >
                        <Plus className="w-5 h-5" aria-hidden="true" />
                        Create project
                    </Link>
                </div>
            )}

            {!error && data.length > 0 && (
                <>
                    {/* Totals */}
                    <section
                        aria-label="Totals"
                        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
                    >
                        {[
                            {
                                label: "Open Projects",
                                value: summary.openProjects,
                                icon: FolderOpen,
                                tile: "bg-tile-lavender",
                                ink: "text-accent",
                            },
                            {
                                label: "Total Tasks",
                                value: summary.totalTasks,
                                icon: CircleCheck,
                                tile: "bg-tile-mint",
                                ink: "text-green-600",
                            },
                            {
                                label: "At-Risk Tasks",
                                value: summary.atRisk,
                                icon: TriangleAlert,
                                tile: "bg-tile-peach",
                                ink: "text-orange-600",
                            },
                            {
                                label: "Team Members",
                                value: summary.team,
                                icon: Users,
                                tile: "bg-tile-sky",
                                ink: "text-blue-600",
                            },
                        ].map((s) => (
                            <div
                                key={s.label}
                                className={`${s.tile} rounded-3xl p-5 sm:px-7 sm:py-6 flex items-center gap-4 shadow-card`}
                            >
                                <s.icon
                                    className={`w-9 h-9 shrink-0 ${s.ink}`}
                                    strokeWidth={1.6}
                                    aria-hidden="true"
                                />
                                <div>
                                    <p className="num text-3xl font-extrabold text-ink leading-none">
                                        {s.value}
                                    </p>
                                    <p className="mt-1.5 text-ink-soft">
                                        {s.label}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5">
                        {/* Project risk overview */}
                        <section
                            aria-labelledby="overview-title"
                            className={`${card} p-6 md:col-span-2 xl:col-span-5`}
                        >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                                <div>
                                    <h2
                                        id="overview-title"
                                        className="text-xl font-extrabold text-ink"
                                    >
                                        Project Risk Overview
                                    </h2>
                                    <p className="mt-1 text-sm text-ink-soft">
                                        Higher score = higher risk · 0 healthy,
                                        100 worst
                                    </p>
                                </div>
                                <Link
                                    to="/projects"
                                    className={`shrink-0 ${link}`}
                                >
                                    View All Projects
                                    <ArrowRight
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </div>
                            <ul className="mt-5 space-y-3">
                                {summary.byRisk.map(({ project, health }) => {
                                    const score = health?.riskScore ?? 0;
                                    const level = riskLevel(score);
                                    return (
                                        <li key={project._id}>
                                            <Link
                                                to={`/projects/${project._id}`}
                                                className="flex items-center gap-3 rounded-2xl p-1.5 -mx-1.5 hover:bg-canvas transition-colors"
                                            >
                                                <span className="w-10 h-10 shrink-0 rounded-xl border border-line bg-surface flex items-center justify-center text-ink-soft">
                                                    <FolderOpen
                                                        className="w-5 h-5"
                                                        strokeWidth={1.7}
                                                        aria-hidden="true"
                                                    />
                                                </span>
                                                {/* Two lines: name, score and level; then the bar */}
                                                <span className="flex-1 min-w-0">
                                                    <span className="flex items-center gap-3">
                                                        <span className="flex-1 min-w-0 font-bold text-ink truncate">
                                                            {project.name}
                                                        </span>
                                                        <span className="num shrink-0 font-extrabold text-ink">
                                                            {health
                                                                ? score
                                                                : "—"}
                                                        </span>
                                                        <span
                                                            className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${level.pill}`}
                                                        >
                                                            {level.label}
                                                        </span>
                                                    </span>
                                                    <span
                                                        className="mt-2 block h-2 rounded-full bg-subtle overflow-hidden"
                                                        aria-hidden="true"
                                                    >
                                                        <span
                                                            className={`block h-full rounded-full ${level.bar}`}
                                                            style={{
                                                                width: `${Math.max(score, 3)}%`,
                                                            }}
                                                        />
                                                    </span>
                                                </span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>

                        {/* Risk breakdown */}
                        <section
                            aria-labelledby="breakdown-title"
                            className={`${card} p-6 xl:col-span-3`}
                        >
                            <h2
                                id="breakdown-title"
                                className="text-xl font-extrabold text-ink"
                            >
                                Risk Breakdown
                            </h2>
                            <div className="mt-5 flex flex-col items-center gap-5">
                                <Donut segments={summary.breakdown} total={n} />
                                <ul className="w-full space-y-3">
                                    {summary.breakdown.map((t) => (
                                        <li
                                            key={t.key}
                                            className="flex items-center gap-2.5 text-sm"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="w-3 h-3 rounded-full shrink-0"
                                                style={{ background: t.color }}
                                            />
                                            <span className="flex-1 text-ink-soft whitespace-nowrap">
                                                {t.label}
                                            </span>
                                            <span className="num font-bold text-ink">
                                                {t.count}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>

                        {/* Alerts */}
                        <section
                            aria-labelledby="alerts-title"
                            className={`${card} p-6 xl:col-span-4`}
                        >
                            <div className="flex items-center justify-between gap-4">
                                <h2
                                    id="alerts-title"
                                    className="flex items-center gap-2.5 text-xl font-extrabold text-ink"
                                >
                                    <Radar
                                        className="w-5 h-5 text-accent"
                                        aria-hidden="true"
                                    />
                                    Risk Alerts
                                </h2>
                                <Link to="/risks" className={link}>
                                    View All
                                    <ArrowRight
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </div>
                            {summary.alerts.length === 0 ? (
                                <p className="mt-6 text-ink-soft">
                                    Nothing needs attention. New risks show up
                                    here as soon as they are detected.
                                </p>
                            ) : (
                                <ul className="mt-4 space-y-2.5">
                                    {summary.alerts.map((risk) => {
                                        const t =
                                            RISK_TYPES[risk.type] ||
                                            RISK_TYPES.STAGNATION;
                                        return (
                                            <li key={risk._id}>
                                                <Link
                                                    to={`/projects/${risk.project._id}`}
                                                    className="flex items-center gap-3.5 p-3 rounded-2xl border border-line bg-surface hover:border-line-strong hover:shadow-card transition-shadow"
                                                >
                                                    <span
                                                        className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${t.tile}`}
                                                    >
                                                        <t.icon
                                                            className="w-5 h-5"
                                                            aria-hidden="true"
                                                        />
                                                    </span>
                                                    <span className="flex-1 min-w-0">
                                                        <span className="block font-bold text-ink">
                                                            {t.label}
                                                        </span>
                                                        <span className="text-sm text-ink-soft line-clamp-2 xl:line-clamp-3">
                                                            {risk.message}
                                                        </span>
                                                    </span>
                                                    <ChevronRight
                                                        className="w-5 h-5 shrink-0 text-muted"
                                                        aria-hidden="true"
                                                    />
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>
                    </div>

                    {/* Task board of the riskiest (or chosen) project */}
                    {board && (
                        <section
                            aria-labelledby="board-title"
                            className={`${card} p-6`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <h2
                                    id="board-title"
                                    className="text-2xl font-extrabold text-ink"
                                >
                                    Tasks —{" "}
                                    <span className="text-accent-ink">
                                        {board.project.name}
                                    </span>
                                </h2>
                                <div className="flex items-center gap-3">
                                    {data.length > 1 && (
                                        <span className="relative">
                                            <select
                                                aria-label="Show tasks for project"
                                                value={board.project._id}
                                                onChange={(e) =>
                                                    setBoardProjectId(
                                                        e.target.value,
                                                    )
                                                }
                                                className="appearance-none bg-surface border border-line rounded-xl pl-3 pr-9 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                                            >
                                                {summary.byRisk.map(
                                                    ({ project }) => (
                                                        <option
                                                            key={project._id}
                                                            value={project._id}
                                                        >
                                                            {project.name}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                            <ChevronDown
                                                aria-hidden="true"
                                                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
                                            />
                                        </span>
                                    )}
                                    <Link
                                        to={`/projects/${board.project._id}`}
                                        className={link}
                                    >
                                        View Board
                                        <ArrowRight
                                            className="w-4 h-4"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </div>
                            </div>

                            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                    { status: "Todo", tint: "bg-subtle" },
                                    {
                                        status: "In Progress",
                                        tint: "bg-tile-lavender",
                                    },
                                    { status: "Done", tint: "bg-tile-mint" },
                                ].map(({ status, tint }) => {
                                    const tasks = board.tasks.filter(
                                        (t) => t.status === status,
                                    );
                                    return (
                                        <div
                                            key={status}
                                            className={`${tint} rounded-2xl p-3`}
                                        >
                                            <h3 className="px-1.5 pt-1 pb-3 text-lg font-bold text-ink">
                                                {status}{" "}
                                                <span className="num font-medium text-muted">
                                                    ({tasks.length})
                                                </span>
                                            </h3>
                                            <ul className="space-y-2.5">
                                                {tasks
                                                    .slice(0, 3)
                                                    .map((task) => {
                                                        const who =
                                                            task.assignees?.[0];
                                                        const whoName =
                                                            who?.fullName ||
                                                            who?.username;
                                                        return (
                                                            <li
                                                                key={task._id}
                                                                className="bg-surface rounded-xl p-3.5 shadow-card"
                                                            >
                                                                <div className="flex items-start gap-2.5">
                                                                    {status ===
                                                                        "Done" && (
                                                                        <CircleCheck
                                                                            className="w-5 h-5 mt-0.5 shrink-0 text-white fill-green-500"
                                                                            aria-hidden="true"
                                                                        />
                                                                    )}
                                                                    <p className="flex-1 font-semibold text-ink leading-snug">
                                                                        {
                                                                            task.title
                                                                        }
                                                                    </p>
                                                                </div>
                                                                <div className="mt-2.5 flex items-center justify-between gap-2 text-sm text-muted">
                                                                    <span className="flex items-center gap-1.5">
                                                                        <CalendarDays
                                                                            className="w-4 h-4"
                                                                            aria-hidden="true"
                                                                        />
                                                                        {task.dueDate
                                                                            ? format(
                                                                                  new Date(
                                                                                      task.dueDate,
                                                                                  ),
                                                                                  "MMM d",
                                                                              )
                                                                            : "No due date"}
                                                                    </span>
                                                                    {whoName && (
                                                                        <span
                                                                            title={
                                                                                whoName
                                                                            }
                                                                            className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center"
                                                                        >
                                                                            {whoName[0].toUpperCase()}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </li>
                                                        );
                                                    })}
                                                {tasks.length > 3 && (
                                                    <li>
                                                        <Link
                                                            to={`/projects/${board.project._id}`}
                                                            className="block px-1.5 py-1 text-sm font-semibold text-accent-ink hover:text-accent"
                                                        >
                                                            +{tasks.length - 3}{" "}
                                                            more
                                                        </Link>
                                                    </li>
                                                )}
                                                {tasks.length === 0 && (
                                                    <li className="px-1.5 pb-2 text-sm text-muted">
                                                        No tasks
                                                    </li>
                                                )}
                                            </ul>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    );
};

export default Dashboard;
