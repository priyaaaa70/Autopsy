// Account enumeration and rate limiting on the auth routes.
// The tests run in order and share the rate-limit counters of this process,
// so the generic-message tests come first and each limit test counts the
// requests already used.
// No test sends a real email: forgot-password is only called for unknown or
// invalid emails, and register only with invalid data.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestApp, teardownTestApp, createUser } from "./helpers.js";

let api;
let limits;

before(async () => {
    api = await setupTestApp();
    limits = await import("../src/middlewares/rateLimit.middleware.js");
    await createUser("alice");
});
after(teardownTestApp);

const login = (email, password) =>
    api.post("/api/auth/login").send({ email, password });

const forgotPassword = (email) =>
    api.post("/api/auth/forgot-password").send({ email });

// Sends requests until one is rate limited; returns [attempts, response]
const untilLimited = async (send, maxAttempts) => {
    for (let i = 1; i <= maxAttempts; i++) {
        const res = await send();
        if (res.status === 429) return [i, res];
    }
    return [Infinity, null];
};

const assertJson429 = (res) => {
    assert.equal(res.status, 429);
    assert.equal(res.body.success, false);
    assert.equal(typeof res.body.message, "string");
    assert.ok(res.headers["ratelimit-policy"], "RateLimit-Policy header");
};

describe("no account enumeration", () => {
    it("login gives the same answer for an unknown email and a wrong password", async () => {
        const unknown = await login("nobody@test.local", "Passw0rd!x");
        const wrong = await login("alice@test.local", "Wrong!pass1");

        assert.equal(unknown.status, 401);
        assert.equal(wrong.status, 401);
        assert.equal(unknown.body.message, "Invalid email or password");
        assert.equal(wrong.body.message, unknown.body.message);
    });

    it("forgot-password answers 200 with a generic message for an unknown email", async () => {
        const res = await forgotPassword("nobody@test.local");
        assert.equal(res.status, 200);
        assert.equal(
            res.body.message,
            "If an account exists for this email, a password reset link has been sent",
        );
    });
});

describe("rate limits", () => {
    it("successful logins are not counted", async () => {
        for (let i = 0; i < limits.LOGIN_LIMIT + 5; i++) {
            const res = await login("alice@test.local", "Passw0rd!x");
            assert.equal(res.status, 200, `login ${i + 1}`);
        }
    });

    it("failed logins are limited", async () => {
        // The enumeration test already used 2 failed logins, so the request
        // after the remaining (LOGIN_LIMIT - 2) is refused
        const [attempts, res] = await untilLimited(
            () => login("alice@test.local", "Wrong!pass1"),
            limits.LOGIN_LIMIT,
        );
        assert.equal(attempts, limits.LOGIN_LIMIT - 1);
        assertJson429(res);
        assert.match(res.body.message, /Too many failed login attempts/);
    });

    it("once limited, even the right password is refused until the window ends", async () => {
        const res = await login("alice@test.local", "Passw0rd!x");
        assert.equal(res.status, 429);
    });

    it("forgot-password requests are limited", async () => {
        // 1 request was already used by the enumeration test
        const [attempts, res] = await untilLimited(
            () => forgotPassword("nobody@test.local"),
            limits.EMAIL_LIMIT + 1,
        );
        assert.equal(attempts, limits.EMAIL_LIMIT);
        assertJson429(res);
    });

    it("registration is limited, including invalid attempts", async () => {
        const [attempts, res] = await untilLimited(
            () => api.post("/api/auth/register").send({ email: "bad" }),
            limits.REGISTER_LIMIT + 1,
        );
        assert.equal(attempts, limits.REGISTER_LIMIT + 1);
        assertJson429(res);
    });

    it("password reset attempts are limited", async () => {
        const [attempts, res] = await untilLimited(
            () =>
                api
                    .post("/api/auth/reset-forgot-password/not-a-real-token")
                    .send({ newPassword: "N3w!Passw0rd" }),
            limits.PASSWORD_CHANGE_LIMIT + 1,
        );
        assert.equal(attempts, limits.PASSWORD_CHANGE_LIMIT + 1);
        assertJson429(res);
    });
});
