import { useState, useEffect } from "react";
import { useAuth } from "../context/useAuth";
import { User, Lock, Loader2, Save, Mail } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

const Settings = () => {
    const { user, changePassword, resendVerificationEmail, checkAuth } =
        useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const [passwordForm, setPasswordForm] = useState({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);
    const [verifyLoading, setVerifyLoading] = useState(false);

    useEffect(() => {
        if (searchParams.get("verified") === "true") {
            toast.success("Email verified successfully!");
            checkAuth(); // Refresh user data
            setSearchParams({}); // Clear the query param
        }
    }, [searchParams, setSearchParams, checkAuth]);

    const handlePasswordChange = (e) => {
        setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value });
    };

    const handleSubmitPassword = async (e) => {
        e.preventDefault();

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        if (passwordForm.newPassword.length < 8) {
            toast.error("Password must be at least 8 characters");
            return;
        }

        setLoading(true);

        const result = await changePassword(
            passwordForm.oldPassword,
            passwordForm.newPassword,
        );

        if (result.success) {
            setPasswordForm({
                oldPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
        }

        setLoading(false);
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-ink">Settings</h1>
                <p className="text-muted mt-1">Manage your account settings</p>
            </div>

            {/* Profile Section */}
            <div className="bg-surface rounded-2xl border border-line p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                        <User className="w-4 h-4 text-accent-ink" />
                    </div>
                    <h2 className="text-lg font-semibold text-ink">Profile</h2>
                </div>

                <div className="flex items-center gap-6 mb-6">
                    <div className="w-20 h-20 bg-accent rounded-2xl flex items-center justify-center">
                        <span className="text-3xl font-bold text-white">
                            {user?.username?.[0]?.toUpperCase() || "U"}
                        </span>
                    </div>
                    <div>
                        <h3 className="text-xl font-medium text-ink">
                            {user?.username}
                        </h3>
                        <p className="text-muted">{user?.email}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-subtle rounded-xl p-4">
                        <label className="block text-sm font-medium text-muted mb-1">
                            Username
                        </label>
                        <p className="text-ink font-medium">{user?.username}</p>
                    </div>
                    <div className="bg-subtle rounded-xl p-4">
                        <label className="block text-sm font-medium text-muted mb-1">
                            Email
                        </label>
                        <p className="text-ink font-medium">{user?.email}</p>
                    </div>
                    <div className="bg-subtle rounded-xl p-4">
                        <label className="block text-sm font-medium text-muted mb-1">
                            Email Verified
                        </label>
                        <div className="flex items-center gap-3">
                            <p
                                className={`font-medium ${user?.isEmailVerified ? "text-green-800" : "text-yellow-800"}`}
                            >
                                {user?.isEmailVerified
                                    ? "✓ Verified"
                                    : "○ Not verified"}
                            </p>
                            {!user?.isEmailVerified && (
                                <button
                                    onClick={async () => {
                                        setVerifyLoading(true);
                                        await resendVerificationEmail();
                                        setVerifyLoading(false);
                                    }}
                                    disabled={verifyLoading}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-accent-soft hover:bg-violet-200 text-accent-ink rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {verifyLoading ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                        <Mail className="w-3 h-3" />
                                    )}
                                    Verify Email
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="bg-subtle rounded-xl p-4">
                        <label className="block text-sm font-medium text-muted mb-1">
                            Member Since
                        </label>
                        <p className="text-ink font-medium">
                            {user?.createdAt
                                ? new Date(user.createdAt).toLocaleDateString()
                                : "N/A"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Change Password Section */}
            <div className="bg-surface rounded-2xl border border-line p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 bg-accent-soft rounded-lg flex items-center justify-center">
                        <Lock className="w-4 h-4 text-accent-ink" />
                    </div>
                    <h2 className="text-lg font-semibold text-ink">
                        Change Password
                    </h2>
                </div>

                <form onSubmit={handleSubmitPassword} className="space-y-5">
                    <div>
                        <label
                            htmlFor="oldPassword"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Current Password
                        </label>
                        <input
                            id="oldPassword"
                            name="oldPassword"
                            type="password"
                            value={passwordForm.oldPassword}
                            onChange={handlePasswordChange}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            placeholder="Enter current password"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="newPassword"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            New Password
                        </label>
                        <input
                            id="newPassword"
                            name="newPassword"
                            type="password"
                            value={passwordForm.newPassword}
                            onChange={handlePasswordChange}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            placeholder="Enter new password"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="confirmPassword"
                            className="block text-sm font-medium text-ink-soft mb-2"
                        >
                            Confirm New Password
                        </label>
                        <input
                            id="confirmPassword"
                            name="confirmPassword"
                            type="password"
                            value={passwordForm.confirmPassword}
                            onChange={handlePasswordChange}
                            className="w-full px-4 py-3 bg-subtle border border-line rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all input-glow"
                            placeholder="Confirm new password"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center justify-center gap-2 w-full md:w-auto px-6 py-3 bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Updating...
                            </>
                        ) : (
                            <>
                                <Save className="w-5 h-5" />
                                Update Password
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Settings;
