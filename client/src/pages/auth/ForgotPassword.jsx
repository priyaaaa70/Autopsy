import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { Mail, Loader2, ArrowLeft } from "lucide-react";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const { forgotPassword } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const result = await forgotPassword(email);

        if (result.success) {
            setSent(true);
        }

        setLoading(false);
    };

    if (sent) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-canvas px-4">
                <div className="max-w-md w-full text-center">
                    <div className="bg-surface p-8 rounded-2xl border border-line shadow-2xl">
                        <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <Mail className="w-8 h-8 text-green-700" />
                        </div>
                        <h2 className="text-2xl font-bold text-ink mb-2">
                            Check Your Email
                        </h2>
                        <p className="text-muted mb-6">
                            We've sent a password reset link to{" "}
                            <strong className="text-ink">{email}</strong>
                        </p>
                        <Link
                            to="/login"
                            className="inline-flex items-center text-accent-ink hover:text-accent transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back to Sign In
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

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
                        Forgot Password?
                    </h1>
                    <p className="text-muted">
                        No worries, we'll send you reset instructions
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6 bg-surface p-8 rounded-2xl border border-line shadow-2xl"
                >
                    <div>
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Email Address
                        </label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted w-5 h-5" />
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-12 pr-4 py-3.5 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                                placeholder="Enter your email"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center py-3.5 px-4 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-all"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                Sending...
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

export default ForgotPassword;
