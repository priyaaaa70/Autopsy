// Global error handler, 404 handler and JWT middleware.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestApp, teardownTestApp, createUser, auth } from "./helpers.js";

let api;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);

// Every error must be JSON in the ApiResponse shape
const assertJsonError = (res, status) => {
    assert.equal(res.status, status);
    assert.match(res.headers["content-type"], /application\/json/);
    assert.equal(res.body.success, false);
    assert.equal(res.body.data, null);
    assert.equal(typeof res.body.message, "string");
    assert.ok(Array.isArray(res.body.errors));
};

describe("error handling", () => {
    it("health check responds 200", async () => {
        const res = await api.get("/api/health");
        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
    });

    it("unknown route returns a JSON 404", async () => {
        const res = await api.get("/api/does-not-exist");
        assertJsonError(res, 404);
    });

    it("malformed JSON body returns 400", async () => {
        const res = await api
            .post("/api/auth/login")
            .set("Content-Type", "application/json")
            .send("{not json");
        assertJsonError(res, 400);
        assert.equal(res.body.message, "Request body is not valid JSON");
    });

    it("validation errors return 422 with field names", async () => {
        const res = await api
            .post("/api/auth/register")
            .send({ email: "bad", username: "AB", password: "short" });
        assertJsonError(res, 422);
        const fields = res.body.errors.map((e) => Object.keys(e)[0]);
        assert.ok(fields.includes("email"));
        assert.ok(fields.includes("username"));
        assert.ok(fields.includes("password"));
        assert.ok(!fields.includes("undefined"));
    });

    it("invalid ObjectId in the URL returns 400, not 500", async () => {
        const { token } = await createUser("idchecker");
        const res = await api
            .get("/api/risks/not-an-id/get-project-risks")
            .set(auth(token));
        assertJsonError(res, 400);
    });
});

describe("JWT middleware", () => {
    it("rejects requests without a token", async () => {
        const res = await api.get("/api/projects/get-projects");
        assertJsonError(res, 401);
        assert.equal(res.body.message, "Unauthorized Request");
    });

    it("rejects a malformed token", async () => {
        const res = await api
            .get("/api/projects/get-projects")
            .set(auth("not-a-jwt"));
        assertJsonError(res, 401);
        assert.equal(res.body.message, "Invalid or expired access token");
    });

    it("accepts a valid token", async () => {
        const { token } = await createUser("validtoken");
        const res = await api
            .get("/api/projects/get-projects")
            .set(auth(token));
        assert.equal(res.status, 200);
    });
});
