import { useState, useEffect } from "react";
import { authAPI } from "../services/api";
import toast from "react-hot-toast";
import { AuthContext } from "./auth-context";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        try {
            const token = localStorage.getItem("accessToken");
            if (!token) {
                setLoading(false);
                return;
            }

            const response = await authAPI.getCurrentUser();
            setUser(response.data.data.user);
        } catch {
            localStorage.removeItem("accessToken");
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        try {
            const response = await authAPI.login({ email, password });
            const { user, accessToken } = response.data.data;
            localStorage.setItem("accessToken", accessToken);
            setUser(user);
            toast.success("Logged in successfully!");
            return { success: true };
        } catch (error) {
            // Right password, unverified email: the login page offers a resend
            if (error.response?.data?.errors?.includes("EMAIL_NOT_VERIFIED")) {
                return { success: false, needsVerification: true };
            }
            const message = error.response?.data?.message || "Login failed";
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const register = async (userData) => {
        try {
            const response = await authAPI.register(userData);
            toast.success(
                "Account created! Check your email and verify it before logging in.",
            );
            return { success: true, data: response.data };
        } catch (error) {
            const message =
                error.response?.data?.message || "Registration failed";
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const logout = async () => {
        try {
            await authAPI.logout();
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            localStorage.removeItem("accessToken");
            setUser(null);
            toast.success("Logged out successfully");
        }
    };

    const forgotPassword = async (email) => {
        try {
            await authAPI.forgotPassword(email);
            toast.success("Password reset email sent!");
            return { success: true };
        } catch (error) {
            const message =
                error.response?.data?.message || "Failed to send reset email";
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const resetPassword = async (token, newPassword) => {
        try {
            await authAPI.resetPassword(token, newPassword);
            toast.success("Password reset successfully!");
            return { success: true };
        } catch (error) {
            const message =
                error.response?.data?.message || "Failed to reset password";
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const changePassword = async (oldPassword, newPassword) => {
        try {
            await authAPI.changePassword(oldPassword, newPassword);
            toast.success("Password changed successfully!");
            return { success: true };
        } catch (error) {
            const message =
                error.response?.data?.message || "Failed to change password";
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const resendVerificationEmail = async (email) => {
        try {
            await authAPI.resendVerificationEmail(email);
            toast.success("Verification email sent! Please check your inbox.");
            return { success: true };
        } catch (error) {
            const message =
                error.response?.data?.message ||
                "Failed to send verification email";
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        changePassword,
        resendVerificationEmail,
        checkAuth,
    };

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
};
