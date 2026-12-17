import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/useAuth";
import { Mail, Lock, Loader2, Sparkles, ArrowRight } from "lucide-react";

const Login = () => {
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [loading, setLoading] = useState(false);
    // Set when the password was right but the email is not verified yet
    const [needsVerification, setNeedsVerification] = useState(false);
    const [resending, setResending] = useState(false);
    const { login, resendVerificationEmail } = useAuth();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    // The verification link in the email redirects here with the outcome
    useEffect(() => {
        const verified = searchParams.get("verified");
        if (!verified) return;
        if (verified === "true") {
            toast.success("Email verified! You can log in now.");
        } else {
            toast.error(
                "This verification link is invalid or has expired. Log in to get a new one.",
            );
        }
        setSearchParams({}, { replace: true });
    }, [searchParams, setSearchParams]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        if (e.target.name === "email") setNeedsVerification(false);
    };

    const handleResend = async () => {
        setResending(true);
        await resendVerificationEmail(formData.email);
        setResending(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const result = await login(formData.email, formData.password);

        if (result.success) {
            navigate("/dashboard");
        }
        setNeedsVerification(Boolean(result.needsVerification));

        setLoading(false);
    };

    return (
        <div className="h-screen flex overflow-hidden bg-canvas">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-canvas relative overflow-hidden">
                {/* Circle pattern */}
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNCAxNCA2LjI2OCAxNCAxNC02LjI2OCAxNC0xNCAxNHoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L2c+PC9zdmc+')] opacity-40"></div>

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
                        Manage Projects
                        <span className="block mt-2 text-accent-ink">
                            with Confidence
                        </span>
                    </h1>
                    <p className="text-muted text-lg xl:text-xl max-w-md mb-12 leading-relaxed">
                        AI-powered project management that helps you identify
                        risks, track progress, and deliver on time.
                    </p>

                    {/* Features */}
                    <div className="space-y-4">
                        {[
                            "Flags stalled, unstable and overdue tasks",
                            "Explains each risk in plain language",
                            "One shared risk view for the whole team",
                        ].map((feature, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 text-ink-soft"
                            >
                                <div className="w-8 h-8 rounded-lg bg-accent-soft border border-violet-200 flex items-center justify-center">
                                    <Sparkles className="w-4 h-4 text-accent-ink" />
                                </div>
                                <span>{feature}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel - Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-8 bg-canvas overflow-y-auto">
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
                    <div className="text-center mb-10">
                        <h2 className="text-3xl font-bold text-ink mb-3">
                            Welcome back
                        </h2>
                        <p className="text-muted">
                            Sign in to continue to your dashboard
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-5">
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
                                        placeholder="Enter your password"
                                    />
                                </div>
                            </div>
                        </div>

                        {needsVerification && (
                            <div
                                role="alert"
                                className="rounded-xl border border-violet-200 bg-accent-soft p-4 text-sm text-ink-soft"
                            >
                                <p className="font-semibold text-ink mb-1">
                                    Verify your email to log in
                                </p>
                                <p className="mb-3">
                                    We sent a link to {formData.email}. Open it,
                                    then sign in again.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleResend}
                                    disabled={resending}
                                    className="flex items-center gap-1.5 font-semibold text-accent-ink hover:text-accent disabled:opacity-50 transition-colors"
                                >
                                    {resending ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Mail className="w-4 h-4" />
                                    )}
                                    Resend verification email
                                </button>
                            </div>
                        )}

                        <div className="flex justify-end">
                            <Link
                                to="/forgot-password"
                                className="text-sm text-accent-ink hover:text-accent transition-colors font-medium"
                            >
                                Forgot password?
                            </Link>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign In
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
                            Don't have an account?{" "}
                            <Link
                                to="/register"
                                className="text-accent-ink hover:text-accent font-semibold transition-colors"
                            >
                                Create account
                            </Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
