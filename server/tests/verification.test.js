// Email verification: login requires it, the link verifies the account,
// and the resend endpoint works without logging in.
// Emails are captured by the test outbox in utils/mail.js, never sent.
// Register and resend share rate limits within this file, so it stays
// under 5 of each.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
    setupTestApp,
    teardownTestApp,
    clearDatabase,
    createUser,
    models,
} from "./helpers.js";

let api;
let testMail;

before(async () => {
    api = await setupTestApp();
    ({ testMail } = await import("../src/utils/mail.js"));
});
after(teardownTestApp);
beforeEach(async () => {
    await clearDatabase();
    testMail.outbox.length = 0;
    testMail.fail = false;
});

const NEW_USER = {
    email: "dana@test.local",
    username: "dana",
    password: "Passw0rd!x",
};

const register = (data = NEW_USER) => api.post("/api/auth/register").send(data);

const login = (email, password = "Passw0rd!x") =>
    api.post("/api/auth/login").send({ email, password });

// "/api/auth/verify-email/<token>" from the last email in the outbox
const lastVerifyPath = () => {
    const mail = testMail.outbox.at(-1);
    return new URL(mail.mailgenContent.body.action.button.link).pathname;
};

describe("login requires a verified email", () => {
    it("refuses an unverified user with 403 and no tokens", async () => {
        await createUser("dana", { verified: false });
        const res = await login("dana@test.local");

        assert.equal(res.status, 403);
        assert.deepEqual(res.body.errors, ["EMAIL_NOT_VERIFIED"]);
        assert.equal(res.body.data, null);
        assert.equal(res.headers["set-cookie"], undefined);
    });

    it("checks the password first, so a wrong password is still 401", async () => {
        await createUser("dana", { verified: false });
        const res = await login("dana@test.local", "Wrong!pass1");
        assert.equal(res.status, 401);
        assert.equal(res.body.message, "Invalid email or password");
    });

    it("lets a verified user log in", async () => {
        await createUser("dana");
        const res = await login("dana@test.local");
        assert.equal(res.status, 200);
        assert.ok(res.body.data.accessToken);
    });
});

describe("register then verify", () => {
    it("register emails a link, and the link unlocks login", async () => {
        const reg = await register();
        assert.equal(reg.status, 201);
        assert.equal(reg.body.data.user.isEmailVerified, false);
        assert.equal(testMail.outbox.length, 1);
        assert.equal(testMail.outbox[0].email, NEW_USER.email);

        assert.equal((await login(NEW_USER.email)).status, 403);

        const verify = await api.get(lastVerifyPath());
        assert.equal(verify.status, 302);
        assert.match(verify.headers.location, /\/login\?verified=true$/);

        assert.equal((await login(NEW_USER.email)).status, 200);
    });

    it("a used or made-up link redirects to the login page as invalid", async () => {
        const res = await api.get("/api/auth/verify-email/not-a-real-token");
        assert.equal(res.status, 302);
        assert.match(res.headers.location, /\/login\?verified=invalid$/);
    });

    it("if the email cannot be sent, no account is left behind", async () => {
        testMail.fail = true;
        const failed = await register();
        assert.equal(failed.status, 502);

        const { User } = await models();
        assert.equal(await User.countDocuments({ email: NEW_USER.email }), 0);

        // So registering again works instead of returning 409
        testMail.fail = false;
        assert.equal((await register()).status, 201);
    });
});

describe("resend verification email", () => {
    const resend = (email) =>
        api.post("/api/auth/resend-verification-email").send({ email });
    const GENERIC =
        "If this email needs verifying, a new verification link has been sent";

    it("works without logging in and sends a link that verifies", async () => {
        await createUser("dana", { verified: false });
        const res = await resend("dana@test.local");

        assert.equal(res.status, 200);
        assert.equal(testMail.outbox.length, 1);

        await api.get(lastVerifyPath());
        assert.equal((await login("dana@test.local")).status, 200);
    });

    it("gives the same answer for unknown and verified emails, without sending", async () => {
        await createUser("erin");
        const unknown = await resend("nobody@test.local");
        const verified = await resend("erin@test.local");

        assert.equal(unknown.status, 200);
        assert.equal(verified.status, 200);
        assert.equal(unknown.body.message, GENERIC);
        assert.equal(verified.body.message, GENERIC);
        assert.equal(testMail.outbox.length, 0);
    });
});

describe("refresh requires a verified email", () => {
    it("a session opened before verification was required cannot be refreshed", async () => {
        await createUser("dana");
        const loginRes = await login("dana@test.local");
        const cookie = loginRes.headers["set-cookie"].find((c) =>
            c.startsWith("refreshToken="),
        );

        const { User } = await models();
        await User.updateOne(
            { email: "dana@test.local" },
            { isEmailVerified: false },
        );

        const res = await api
            .post("/api/auth/refresh-token")
            .set("Cookie", cookie.split(";")[0]);
        assert.equal(res.status, 401);
    });
});
