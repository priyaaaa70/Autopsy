import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";
import { lazy, Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

// Each page is its own chunk, loaded the first time it is visited
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Projects = lazy(() => import("./pages/projects/Projects"));
const CreateProject = lazy(() => import("./pages/projects/CreateProject"));
const ProjectDetails = lazy(() => import("./pages/projects/ProjectDetails"));
const EditProject = lazy(() => import("./pages/projects/EditProject"));
const Risks = lazy(() => import("./pages/Risks"));
const Settings = lazy(() => import("./pages/Settings"));

const PageLoader = () => (
    <div className="min-h-screen flex items-center justify-center bg-canvas">
        <Loader2
            className="w-8 h-8 text-accent-ink animate-spin"
            aria-label="Loading"
        />
    </div>
);

function App() {
    return (
        <AuthProvider>
            <Router>
                <Suspense fallback={<PageLoader />}>
                    <Routes>
                        {/* Public Routes */}
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route
                            path="/forgot-password"
                            element={<ForgotPassword />}
                        />
                        <Route
                            path="/reset-password/:resetToken"
                            element={<ResetPassword />}
                        />

                        {/* Protected Routes */}
                        <Route
                            path="/"
                            element={
                                <ProtectedRoute>
                                    <Layout />
                                </ProtectedRoute>
                            }
                        >
                            <Route
                                index
                                element={<Navigate to="/dashboard" replace />}
                            />
                            <Route path="dashboard" element={<Dashboard />} />
                            <Route path="projects" element={<Projects />} />
                            <Route
                                path="projects/new"
                                element={<CreateProject />}
                            />
                            <Route
                                path="projects/:projectId"
                                element={<ProjectDetails />}
                            />
                            <Route
                                path="projects/:projectId/edit"
                                element={<EditProject />}
                            />
                            <Route path="risks" element={<Risks />} />
                            <Route path="settings" element={<Settings />} />
                        </Route>

                        {/* Catch all */}
                        <Route
                            path="*"
                            element={<Navigate to="/dashboard" replace />}
                        />
                    </Routes>
                </Suspense>
            </Router>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: "#ffffff",
                        color: "#1f1b2e",
                        border: "1px solid #e9e4f4",
                    },
                    success: {
                        iconTheme: {
                            primary: "#10b981",
                            secondary: "#fff",
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: "#ef4444",
                            secondary: "#fff",
                        },
                    },
                }}
            />
        </AuthProvider>
    );
}

export default App;
