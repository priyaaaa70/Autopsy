import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { getPasswordError, PASSWORD_HINT } from "../../utils/password";
import { Lock, Loader2, ArrowLeft } from "lucide-react";

const ResetPassword = () => {
    const { resetToken } = useParams();
    const navigate = useNavigate();
    const { resetPassword } = useAuth();

    const [formData, setFormData] = useState({
        password: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        const passwordError = getPasswordError(formData.password);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        setLoading(true);

        const result = await resetPassword(resetToken, formData.password);

        if (result.success) {
            navigate("/login");
        }

        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-canvas px-4 relative overflow-hidden">
            {/* Background Pattern */}

            <div className="max-w-md w-full space-y-8 relative z-10">
                <div className="text-center">
                    <img
                        src="/autopsy-mark.svg"
                        alt="Autopsy"
                        className="w-12 h-12 mx-auto mb-6"
                    />
                    <h1 className="text-3xl font-bold text-ink mb-2">
                        Reset Password
                    </h1>
                    <p className="text-muted">Enter your new password below</p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6 bg-surface p-8 rounded-2xl border border-line shadow-2xl"
                >
                    <div className="space-y-5">
                        <div>
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium text-ink-soft mb-2"
                            >
                                New Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5" />
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-3.5 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                    placeholder="Enter new password"
                                />
                            </div>
                            <p className="mt-1.5 text-xs text-muted">
                                {PASSWORD_HINT}
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="confirmPassword"
                                className="block text-sm font-medium text-ink-soft mb-2"
                            >
                                Confirm New Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5" />
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type="password"
                                    required
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-3.5 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                    placeholder="Confirm new password"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center py-3.5 px-4 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-all"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                Resetting...
                            </>
                        ) : (
                            "Reset Password"
                        )}
                    </button>

                    <Link
                        to="/login"
                        className="flex items-center justify-center text-muted hover:text-ink-soft transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Sign In
                    </Link>
                </form>
            </div>
        </div>
    );
};

export default ResetPassword;
