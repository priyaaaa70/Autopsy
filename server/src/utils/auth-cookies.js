import jwt from "jsonwebtoken";

// Cookie settings for the auth tokens, shared by login, refresh and logout.
//
// In development the client (localhost:5173) and API (localhost:8000) are the
// same site, so `lax` works over plain http. In production they are deployed
// on different domains, so the browser only sends the cookies cross-site with
// `sameSite: "none"`, which requires `secure: true`.
const baseOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
    };
};

// Options for setting a token cookie. The cookie lives exactly as long as the
// token inside it (from its `exp` claim), so it survives a browser restart.
export const tokenCookieOptions = (token) => {
    const { exp } = jwt.decode(token) || {};
    return {
        ...baseOptions(),
        ...(exp ? { maxAge: exp * 1000 - Date.now() } : {}),
    };
};

// clearCookie only works when these match the options the cookie was set with
export const clearCookieOptions = () => baseOptions();
