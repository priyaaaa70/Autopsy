import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { getPasswordError, PASSWORD_HINT } from "../../utils/password";
import {
    Mail,
    Lock,
    User,
    Loader2,
    UserCircle,
    Sparkles,
    ArrowRight,
} from "lucide-react";

const Register = () => {
    const [formData, setFormData] = useState({
        fullName: "",
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setErrors({ ...errors, [e.target.name]: "" });
    };

    const validateForm = () => {
        const newErrors = {};

        if (formData.username.length < 3) {
            newErrors.username = "Username must be at least 3 characters";
        }

        const passwordError = getPasswordError(formData.password);
        if (passwordError) {
            newErrors.password = passwordError;
        }

        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);

        const result = await register({
            fullName: formData.fullName,
            username: formData.username.toLowerCase(),
            email: formData.email,
            password: formData.password,
        });

        if (result.success) {
            navigate("/login");
        }

        setLoading(false);
    };

    return (
        <div className="h-screen flex overflow-hidden bg-canvas">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-canvas relative overflow-hidden">
                {/* Circle pattern */}
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNCAxNCA2LjI2OCAxNCAxNC02LjI2OCAxNC0xNCAxNHoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L2c+PC9zdmc+')] opacity-40"></div>
                {/* Subtle gradient overlay */}

                <div className="relative z-10 flex flex-col justify-center px-16 xl:px-24">
                    {/* Logo */}
                    <div className="flex items-center gap-4 mb-12">
                        <img
                            src="/autopsy-mark.svg"
                            alt="Autopsy"
                            className="w-14 h-14 drop-shadow-lg"
                        />
                        <span className="text-3xl font-bold text-ink">
                            Autopsy
                        </span>
                    </div>

                    {/* Tagline */}
                    <h1 className="text-5xl xl:text-6xl font-bold text-ink leading-tight mb-6">
                        Start Your
                        <span className="block mt-2 text-accent-ink">
                            Journey Today
                        </span>
                    </h1>
                    <p className="text-muted text-lg xl:text-xl max-w-md mb-12 leading-relaxed">
                        Join thousands of teams who trust Autopsy for
                        intelligent project management and risk detection.
                    </p>

                    {/* Features */}
                    <div className="space-y-4">
                        {[
                            "Team Collaboration",
                            "Smart Analytics",
                            "AI-Powered Insights",
                        ].map((feature, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 text-ink-soft"
                            >
                                <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center">
                                    <Sparkles className="w-4 h-4 text-purple-700" />
                                </div>
                                <span>{feature}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            {/* Right Panel - Branding */}
            <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-6 bg-canvas overflow-y-auto">
                <div className="w-full max-w-md">
                    {/* Mobile Logo */}
                    <div className="lg:hidden flex items-center justify-center gap-3 mb-10">
                        <img
                            src="/autopsy-mark.svg"
                            alt="Autopsy"
                            className="w-12 h-12 drop-shadow-lg"
                        />
                        <span className="text-2xl font-bold text-ink">
                            Autopsy
                        </span>
                    </div>

                    {/* Form Header */}
                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-bold text-ink mb-3">
                            Sign Up
                        </h2>
                        <p className="text-muted">
                            Join us and start managing your projects
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-4">
                            <div>
                                <label
                                    htmlFor="fullName"
                                    className="block text-sm font-medium text-ink-soft mb-2"
                                >
                                    Full Name
                                </label>
                                <div className="relative group">
                                    <UserCircle className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5 transition-colors group-focus-within:text-accent-ink" />
                                    <input
                                        id="fullName"
                                        name="fullName"
                                        type="text"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-4 py-3.5 bg-surface border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                        placeholder="Enter your full name"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="username"
                                    className="block text-sm font-medium text-ink-soft mb-2"
                                >
                                    Username
                                </label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5 transition-colors group-focus-within:text-accent-ink" />
                                    <input
                                        id="username"
                                        name="username"
                                        type="text"
                                        required
                                        value={formData.username}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-4 py-3.5 bg-surface border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                        placeholder="Choose a username"
                                    />
                                </div>
                                {errors.username && (
                                    <p className="mt-1.5 text-sm text-red-700">
                                        {errors.username}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-medium text-ink-soft mb-2"
                                >
                                    Email Address
                                </label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5 transition-colors group-focus-within:text-accent-ink" />
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-4 py-3.5 bg-surface border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                        placeholder="name@company.com"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-medium text-ink-soft mb-2"
                                >
                                    Password
                                </label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5 transition-colors group-focus-within:text-accent-ink" />
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        required
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-4 py-3.5 bg-surface border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                        placeholder="Create a password"
                                    />
                                </div>
                                {errors.password && (
                                    <p className="mt-1.5 text-sm text-red-700">
                                        {errors.password}
                                    </p>
                                )}
                                <p className="mt-1.5 text-xs text-muted">
                                    {PASSWORD_HINT}
                                </p>
                            </div>

                            <div>
                                <label
                                    htmlFor="confirmPassword"
                                    className="block text-sm font-medium text-ink-soft mb-2"
                                >
                                    Confirm Password
                                </label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5 transition-colors group-focus-within:text-accent-ink" />
                                    <input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        type="password"
                                        required
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        className="w-full pl-12 pr-4 py-3.5 bg-surface border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                        placeholder="Confirm your password"
                                    />
                                </div>
                                {errors.confirmPassword && (
                                    <p className="mt-1.5 text-sm text-red-700">
                                        {errors.confirmPassword}
                                    </p>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Creating account...
                                </>
                            ) : (
                                <>
                                    Create Account
                                    <ArrowRight className="w-5 h-5" />
                                </>
                            )}
                        </button>

                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-line"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-4 bg-canvas text-muted">
                                    or
                                </span>
                            </div>
                        </div>

                        <p className="text-center text-muted">
                            Already have an account?{" "}
                            <Link
                                to="/login"
                                className="text-accent-ink hover:text-accent font-semibold transition-colors"
                            >
                                Sign in
                            </Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Register;
