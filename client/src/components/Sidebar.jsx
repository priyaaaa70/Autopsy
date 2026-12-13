import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
    Home,
    FolderOpen,
    TriangleAlert,
    Settings,
    LogOut,
    ChevronLeft,
    ChevronRight,
    Menu,
    X,
    Zap,
} from "lucide-react";

const menuItems = [
    { path: "/dashboard", icon: Home, label: "Dashboard" },
    { path: "/projects", icon: FolderOpen, label: "Projects" },
    { path: "/risks", icon: TriangleAlert, label: "Risks" },
    { path: "/settings", icon: Settings, label: "Settings" },
];

const Sidebar = () => {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    const isActive = (path) =>
        path === "/dashboard"
            ? location.pathname === "/dashboard"
            : location.pathname.startsWith(path);

    const closeMobile = () => setMobileOpen(false);
    const displayName = user?.fullName || user?.username || "You";

    const sidebarContent = (
        <div className="flex flex-col h-full px-4 py-6">
            {/* Mark */}
            <Link
                to="/dashboard"
                onClick={closeMobile}
                className={`flex items-center gap-3 px-2 mb-10 ${collapsed ? "justify-center" : ""}`}
            >
                <img
                    src="/autopsy-mark.svg"
                    alt="Autopsy"
                    className="w-10 h-10 shrink-0"
                />
                {!collapsed && (
                    <span className="text-[1.7rem] font-extrabold text-ink tracking-tight">
                        Autopsy
                    </span>
                )}
            </Link>

            {/* Navigation */}
            <nav aria-label="Main" className="space-y-1.5">
                {menuItems.map((item) => {
                    const active = isActive(item.path);
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={closeMobile}
                            aria-label={collapsed ? item.label : undefined}
                            title={collapsed ? item.label : undefined}
                            aria-current={active ? "page" : undefined}
                            className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl text-[1.05rem] transition-colors ${
                                collapsed ? "justify-center" : ""
                            } ${
                                active
                                    ? "bg-violet-200/70 text-ink font-bold"
                                    : "text-ink-soft font-medium hover:bg-accent-soft hover:text-ink"
                            }`}
                        >
                            <item.icon
                                className="w-5 h-5 shrink-0"
                                strokeWidth={active ? 2.2 : 1.8}
                                aria-hidden="true"
                            />
                            {!collapsed && <span>{item.label}</span>}
                        </Link>
                    );
                })}
            </nav>

            <div className="mt-auto space-y-4">
                {/* What the product does, and where to see it */}
                {!collapsed && (
                    <Link
                        to="/risks"
                        onClick={closeMobile}
                        className="relative block overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-violet-100 via-violet-50 to-fuchsia-100 border border-violet-100 hover:border-violet-200 transition-colors"
                    >
                        <span
                            aria-hidden="true"
                            className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-gradient-to-br from-amber-200 to-orange-300 opacity-80"
                        />
                        <span
                            aria-hidden="true"
                            className="absolute -bottom-10 -right-4 w-24 h-24 rounded-full bg-gradient-to-br from-fuchsia-200 to-violet-300 opacity-70"
                        />
                        <Zap
                            className="relative w-7 h-7 text-accent mb-3"
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                        <p className="relative text-[1.35rem] leading-tight font-extrabold text-ink">
                            Risk Monitoring
                        </p>
                        <p className="relative mt-2 text-sm leading-snug text-accent-ink">
                            Automatically flags stagnation, overdue tasks and
                            status flapping, then explains them with AI.
                        </p>
                    </Link>
                )}

                {/* Account */}
                <div
                    className={`flex items-center gap-3 px-2 ${collapsed ? "flex-col" : ""}`}
                >
                    <span
                        aria-hidden="true"
                        className="w-9 h-9 shrink-0 rounded-full bg-violet-200 text-accent-ink font-bold flex items-center justify-center"
                    >
                        {displayName[0]?.toUpperCase()}
                    </span>
                    {!collapsed && (
                        <span className="flex-1 min-w-0">
                            <span className="block text-sm font-semibold text-ink truncate">
                                {displayName}
                            </span>
                            <span className="block text-xs text-muted truncate">
                                {user?.email}
                            </span>
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={handleLogout}
                        aria-label="Log out"
                        title="Log out"
                        className="p-2.5 rounded-xl text-muted hover:text-ink hover:bg-accent-soft transition-colors"
                    >
                        <LogOut className="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile menu button */}
            <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                aria-expanded={mobileOpen}
                className="lg:hidden fixed top-4 left-4 z-40 p-2.5 bg-surface rounded-xl text-ink-soft hover:text-ink border border-line shadow-card"
            >
                <Menu className="w-6 h-6" aria-hidden="true" />
            </button>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-ink/30 z-40"
                    onClick={closeMobile}
                    aria-hidden="true"
                />
            )}
            <div
                className={`lg:hidden fixed inset-y-0 left-0 w-72 bg-canvas z-50 transform transition-transform border-r border-line ${
                    mobileOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <button
                    type="button"
                    onClick={closeMobile}
                    aria-label="Close menu"
                    className="absolute top-5 right-4 p-2 text-muted hover:text-ink hover:bg-accent-soft rounded-lg transition-colors"
                >
                    <X className="w-6 h-6" aria-hidden="true" />
                </button>
                {sidebarContent}
            </div>

            {/* Desktop rail */}
            <aside
                className={`hidden lg:block relative shrink-0 transition-[width] duration-300 ${
                    collapsed ? "w-24" : "w-64"
                }`}
            >
                {sidebarContent}
                <button
                    type="button"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label={
                        collapsed ? "Expand sidebar" : "Collapse sidebar"
                    }
                    aria-expanded={!collapsed}
                    className="absolute -right-3 top-9 w-7 h-7 bg-surface border border-line rounded-full flex items-center justify-center text-muted hover:text-ink shadow-card"
                >
                    {collapsed ? (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    ) : (
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    )}
                </button>
            </aside>
        </>
    );
};

export default Sidebar;
