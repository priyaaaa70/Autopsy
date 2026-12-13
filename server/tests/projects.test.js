// Project CRUD, validation, membership and cleanup on delete.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
    setupTestApp,
    teardownTestApp,
    clearDatabase,
    createUser,
    createProject,
    createTask,
    models,
    auth,
} from "./helpers.js";

let api;
let alice, bob, carol;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(async () => {
    await clearDatabase();
    alice = await createUser("alice");
    bob = await createUser("bob");
    carol = await createUser("carol");
});

describe("create project", () => {
    it("creates a project with the creator as admin", async () => {
        const res = await api
            .post("/api/projects/create-project")
            .set(auth(alice.token))
            .send({ name: "Launch", description: "", deadline: "2027-01-01" });

        assert.equal(res.status, 201);
        assert.equal(res.body.data.status, "pending");
        assert.equal(res.body.data.members.length, 1);
        assert.equal(res.body.data.members[0].role, "admin");
    });

    it("requires a deadline", async () => {
        const res = await api
            .post("/api/projects/create-project")
            .set(auth(alice.token))
            .send({ name: "Launch", deadline: "" });
        assert.equal(res.status, 422);
        assert.deepEqual(res.body.errors, [
            { deadline: "Project deadline is required" },
        ]);
    });

    it("requires a name", async () => {
        const res = await api
            .post("/api/projects/create-project")
            .set(auth(alice.token))
            .send({ name: "  ", deadline: "2027-01-01" });
        assert.equal(res.status, 422);
    });
});

describe("read projects", () => {
    it("lists only projects you are a member of", async () => {
        await createProject(alice.user, { name: "Mine" });
        await createProject(carol.user, { name: "Not mine" });

        const res = await api
            .get("/api/projects/get-projects")
            .set(auth(alice.token));
        assert.equal(res.status, 200);
        assert.deepEqual(
            res.body.data.projects.map((p) => p.name),
            ["Mine"],
        );
    });

    it("returns 404 for a project you are not in", async () => {
        const other = await createProject(carol.user);
        const res = await api
            .get(`/api/projects/${other._id}/get-project`)
            .set(auth(alice.token));
        assert.equal(res.status, 404);
    });
});

describe("update project", () => {
    it("lets an admin change the status", async () => {
        const project = await createProject(alice.user);
        const res = await api
            .put(`/api/projects/${project._id}/update-project`)
            .set(auth(alice.token))
            .send({ status: "active" });
        assert.equal(res.status, 200);
        assert.equal(res.body.data.status, "active");
    });

    it("rejects a task status used as a project status", async () => {
        const project = await createProject(alice.user);
        const res = await api
            .put(`/api/projects/${project._id}/update-project`)
            .set(auth(alice.token))
            .send({ status: "Done" });
        assert.equal(res.status, 422);
    });

    it("does not let a plain member edit the project", async () => {
        const project = await createProject(alice.user, {
            members: [bob.user],
        });
        const res = await api
            .put(`/api/projects/${project._id}/update-project`)
            .set(auth(bob.token))
            .send({ name: "Renamed" });
        assert.equal(res.status, 404);
    });
});

describe("members", () => {
    it("adds a member by memberEmail", async () => {
        const project = await createProject(alice.user);
        const res = await api
            .post(`/api/projects/${project._id}/add-member`)
            .set(auth(alice.token))
            .send({ memberEmail: "bob@test.local" });
        assert.equal(res.status, 200);
        assert.equal(res.body.data.members.length, 2);
    });

    it("rejects an invalid member email with 422", async () => {
        const project = await createProject(alice.user);
        const res = await api
            .post(`/api/projects/${project._id}/add-member`)
            .set(auth(alice.token))
            .send({ memberEmail: "not-an-email" });
        assert.equal(res.status, 422);
    });

    it("returns 404 for an email with no account", async () => {
        const project = await createProject(alice.user);
        const res = await api
            .post(`/api/projects/${project._id}/add-member`)
            .set(auth(alice.token))
            .send({ memberEmail: "nobody@test.local" });
        assert.equal(res.status, 404);
    });
});

describe("delete project", () => {
    it("only an admin can delete", async () => {
        const project = await createProject(alice.user, {
            members: [bob.user],
        });
        const res = await api
            .delete(`/api/projects/${project._id}/delete-project`)
            .set(auth(bob.token));
        assert.equal(res.status, 403);
    });

    it("removes the project's tasks and risks, and nothing else", async () => {
        const { Task, RiskSignal } = await models();
        const project = await createProject(alice.user);
        const other = await createProject(carol.user);
        const task = await createTask(project, alice.user);
        await createTask(other, carol.user);
        await RiskSignal.create({
            project: project._id,
            task: task._id,
            type: "OVERDUE",
            severity: 3,
            message: "late",
        });

        const res = await api
            .delete(`/api/projects/${project._id}/delete-project`)
            .set(auth(alice.token));

        assert.equal(res.status, 200);
        assert.equal(await Task.countDocuments({ project: project._id }), 0);
        assert.equal(
            await RiskSignal.countDocuments({ project: project._id }),
            0,
        );
        assert.equal(await Task.countDocuments({ project: other._id }), 1);
    });
});

describe("adding a member twice", () => {
    it("returns 409 and does not duplicate the member", async () => {
        const { Project } = await models();
        const project = await createProject(alice.user, { members: [bob.user] });

        const res = await api
            .post(`/api/projects/${project._id}/add-member`)
            .set(auth(alice.token))
            .send({ memberEmail: "bob@test.local" });

        assert.equal(res.status, 409);
        assert.equal(res.body.message, "User is already a member of this project");
        const saved = await Project.findById(project._id);
        assert.equal(saved.members.length, 2);
    });

    it("parallel requests add the member only once", async () => {
        const { Project } = await models();
        const project = await createProject(alice.user);
        const add = () =>
            api
                .post(`/api/projects/${project._id}/add-member`)
                .set(auth(alice.token))
                .send({ memberEmail: "bob@test.local" });

        const statuses = (await Promise.all([add(), add(), add()])).map(
            (r) => r.status,
        );

        assert.deepEqual(statuses.sort(), [200, 409, 409]);
        const saved = await Project.findById(project._id);
        assert.equal(saved.members.length, 2);
    });

    it("an admin adding themselves gets 409", async () => {
        const project = await createProject(alice.user);
        const res = await api
            .post(`/api/projects/${project._id}/add-member`)
            .set(auth(alice.token))
            .send({ memberEmail: "alice@test.local" });
        assert.equal(res.status, 409);
    });

    it("a non-admin still gets 404, not 409", async () => {
        const project = await createProject(alice.user, { members: [bob.user] });
        const res = await api
            .post(`/api/projects/${project._id}/add-member`)
            .set(auth(bob.token))
            .send({ memberEmail: "alice@test.local" });
        assert.equal(res.status, 404);
    });
});
