// Mirrors the server's isStrongPassword rule (server/src/validators/user-auth.js)
// so the form can explain a weak password before the request is sent.
export const PASSWORD_HINT =
    "At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol";

// The first rule the password breaks, or null if it is strong enough
export const getPasswordError = (password) => {
    if (password.length < 8) return "Password must be at least 8 characters";
    if (!/[A-Z]/.test(password)) return "Add an uppercase letter";
    if (!/[a-z]/.test(password)) return "Add a lowercase letter";
    if (!/[0-9]/.test(password)) return "Add a number";
    if (!/[^A-Za-z0-9]/.test(password)) return "Add a symbol, such as ! or @";
    return null;
};
