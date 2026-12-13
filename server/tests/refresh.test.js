// Token refresh with the httpOnly refreshToken cookie, rotation, and logout.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
    setupTestApp,
    teardownTestApp,
    clearDatabase,
    createUser,
    auth,
} from "./helpers.js";

let api;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(clearDatabase);

// "refreshToken=abc; Max-Age=...; Path=/; HttpOnly" -> { value, attrs }
const getCookie = (res, name) => {
    const header = (res.headers["set-cookie"] || []).find((c) =>
        c.startsWith(`${name}=`),
    );
    if (!header) return null;
    const [pair, ...attrs] = header.split("; ");
    return { value: pair.slice(name.length + 1), attrs, header };
};

const login = async () => {
    await createUser("alice");
    return api
        .post("/api/auth/login")
        .send({ email: "alice@test.local", password: "Passw0rd!x" });
};

const refresh = (refreshToken) => {
    const req = api.post("/api/auth/refresh-token");
    return refreshToken
        ? req.set("Cookie", `refreshToken=${refreshToken}`)
        : req;
};

describe("login cookies", () => {
    it("sets an httpOnly refresh cookie that outlives the browser session", async () => {
        const res = await login();
        const cookie = getCookie(res, "refreshToken");

        assert.ok(cookie, "refreshToken cookie is set");
        assert.ok(cookie.attrs.includes("HttpOnly"));
        assert.ok(cookie.attrs.includes("SameSite=Lax"));
        // Max-Age makes it persistent; the old cookie vanished on browser close
        const maxAge = cookie.attrs.find((a) => a.startsWith("Max-Age="));
        assert.ok(maxAge, "has Max-Age");
        assert.ok(Number(maxAge.split("=")[1]) > 60 * 60, "lasts about a day");
    });
});

describe("refresh", () => {
    it("issues a new, working access token from the cookie", async () => {
        const loginRes = await login();
        const { value } = getCookie(loginRes, "refreshToken");

        const res = await refresh(value);
        assert.equal(res.status, 200);
        assert.ok(res.body.data.accessToken);

        const me = await api
            .get("/api/auth/current-user")
            .set(auth(res.body.data.accessToken));
        assert.equal(me.status, 200);
        assert.equal(me.body.data.user.username, "alice");
    });

    it("rotates the refresh token: the old one stops working", async () => {
        const loginRes = await login();
        const first = getCookie(loginRes, "refreshToken").value;

        const res = await refresh(first);
        const second = getCookie(res, "refreshToken").value;
        assert.notEqual(second, first);

        assert.equal((await refresh(first)).status, 401);
        assert.equal((await refresh(second)).status, 200);
    });

    it("returns 401 without a refresh token", async () => {
        const res = await refresh(null);
        assert.equal(res.status, 401);
        assert.equal(res.body.message, "Refresh token is required");
    });

    it("returns 401 for a forged refresh token", async () => {
        const res = await refresh("not-a-real-token");
        assert.equal(res.status, 401);
    });

    it("is POST only (it changes server state)", async () => {
        const res = await api.get("/api/auth/refresh-token");
        assert.equal(res.status, 404);
    });
});

describe("logout", () => {
    it("clears both cookies and invalidates the refresh token", async () => {
        const loginRes = await login();
        const { accessToken } = loginRes.body.data;
        const refreshToken = getCookie(loginRes, "refreshToken").value;

        const res = await api.post("/api/auth/logout").set(auth(accessToken));
        assert.equal(res.status, 200);

        for (const name of ["accessToken", "refreshToken"]) {
            const cleared = getCookie(res, name);
            assert.ok(cleared, `${name} is cleared`);
            assert.match(cleared.header, /Expires=Thu, 01 Jan 1970/);
        }

        assert.equal((await refresh(refreshToken)).status, 401);
    });
});
