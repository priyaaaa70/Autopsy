// Login, current user, and the user lookup endpoints.
// Registration is only tested for validation: a successful register sends a
// real verification email, which tests must not do.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
    setupTestApp,
    teardownTestApp,
    clearDatabase,
    createUser,
    createProject,
    auth,
} from "./helpers.js";

let api;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(clearDatabase);

describe("login", () => {
    it("returns a token and never the password", async () => {
        await createUser("alice");
        const res = await api
            .post("/api/auth/login")
            .send({ email: "alice@test.local", password: "Passw0rd!x" });

        assert.equal(res.status, 200);
        assert.ok(res.body.data.accessToken);
        assert.equal(res.body.data.user.email, "alice@test.local");
        assert.equal(res.body.data.user.password, undefined);
        assert.equal(res.body.data.user.refreshToken, undefined);
    });

    it("rejects a wrong password", async () => {
        await createUser("alice");
        const res = await api
            .post("/api/auth/login")
            .send({ email: "alice@test.local", password: "Wrong!pass1" });
        assert.equal(res.status, 401);
    });

    it("rejects an invalid email format with 422", async () => {
        const res = await api
            .post("/api/auth/login")
            .send({ email: "nope", password: "x" });
        assert.equal(res.status, 422);
    });

    it("the returned token works on protected routes", async () => {
        await createUser("alice");
        const login = await api
            .post("/api/auth/login")
            .send({ email: "alice@test.local", password: "Passw0rd!x" });

        const res = await api
            .get("/api/auth/current-user")
            .set(auth(login.body.data.accessToken));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.user.username, "alice");
    });
});

describe("change password", () => {
    const change = (token, newPassword) =>
        api
            .post("/api/auth/change-password")
            .set(auth(token))
            .send({ oldPassword: "Passw0rd!x", newPassword });

    it("rejects a weak new password with the rule in errors", async () => {
        const { token } = await createUser("alice");
        const res = await change(token, "password123");

        assert.equal(res.status, 422);
        assert.match(
            res.body.errors[0].newPassword,
            /uppercase letter, one lowercase letter, one number, and one symbol/,
        );
    });

    it("accepts a strong new password", async () => {
        const { token } = await createUser("alice");
        const res = await change(token, "N3w!Passw0rd");
        assert.equal(res.status, 200);

        const login = await api
            .post("/api/auth/login")
            .send({ email: "alice@test.local", password: "N3w!Passw0rd" });
        assert.equal(login.status, 200);
    });
});

describe("user lookup is limited to project co-members", () => {
    let alice, bob, carol;

    beforeEach(async () => {
        alice = await createUser("alice");
        bob = await createUser("bob");
        carol = await createUser("carol");
        // alice and bob share a project; carol shares nothing with them
        await createProject(alice.user, { members: [bob.user] });
        await createProject(carol.user);
    });

    it("can look up a co-member", async () => {
        const res = await api
            .get(`/api/auth/user/${bob.user._id}`)
            .set(auth(alice.token));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.user.username, "bob");
    });

    it("can look up yourself", async () => {
        const res = await api
            .get(`/api/auth/user/${alice.user._id}`)
            .set(auth(alice.token));
        assert.equal(res.status, 200);
    });

    it("cannot look up a stranger", async () => {
        const res = await api
            .get(`/api/auth/user/${carol.user._id}`)
            .set(auth(alice.token));
        assert.equal(res.status, 404);
    });

    it("bulk lookup drops strangers", async () => {
        const res = await api
            .post("/api/auth/users")
            .set(auth(alice.token))
            .send({ userIds: [bob.user._id, carol.user._id] });
        assert.equal(res.status, 200);
        assert.deepEqual(
            res.body.data.users.map((u) => u.username),
            ["bob"],
        );
    });
});
