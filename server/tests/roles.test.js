// Role permissions inside a project, and protection of the project owner.
//   admin:         everything
//   project_admin: manage tasks, add members, remove plain members
//   member:        view, change task status
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
    setupTestApp,
    teardownTestApp,
    clearDatabase,
    createUser,
    createTask,
    models,
    auth,
} from "./helpers.js";

let api;
let owner, admin2, pa, pa2, member, outsider, project;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(async () => {
    await clearDatabase();
    const { Project } = await models();
    owner = await createUser("owner");
    admin2 = await createUser("admin2");
    pa = await createUser("pa");
    pa2 = await createUser("pa2");
    member = await createUser("member");
    outsider = await createUser("outsider");

    project = await Project.create({
        name: "Roles",
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        owner: owner.user._id,
        members: [
            { user: owner.user._id, role: "admin" },
            { user: admin2.user._id, role: "admin" },
            { user: pa.user._id, role: "project_admin" },
            { user: pa2.user._id, role: "project_admin" },
            { user: member.user._id, role: "member" },
        ],
    });
});

const base = () => `/api/projects/${project._id}`;
const tasks = () => `/api/tasks/${project._id}`;

describe("tasks", () => {
    it("a project admin can create, edit and delete tasks", async () => {
        const created = await api
            .post(`${tasks()}/create-task`)
            .set(auth(pa.token))
            .send({ title: "By PA" });
        assert.equal(created.status, 201);
        const id = created.body.data._id;

        const edited = await api
            .put(`${tasks()}/${id}/update-task`)
            .set(auth(pa.token))
            .send({ title: "Edited by PA" });
        assert.equal(edited.status, 200);

        const deleted = await api
            .delete(`${tasks()}/${id}/delete-task`)
            .set(auth(pa.token));
        assert.equal(deleted.status, 200);
    });

    it("a plain member cannot create or delete tasks", async () => {
        const created = await api
            .post(`${tasks()}/create-task`)
            .set(auth(member.token))
            .send({ title: "Nope" });
        assert.equal(created.status, 403);

        const task = await createTask(project, owner.user);
        const deleted = await api
            .delete(`${tasks()}/${task._id}/delete-task`)
            .set(auth(member.token));
        assert.equal(deleted.status, 403);
    });

    it("a plain member can still change task status", async () => {
        const task = await createTask(project, owner.user);
        const res = await api
            .patch(`${tasks()}/${task._id}/update-status`)
            .set(auth(member.token))
            .send({ status: "In Progress" });
        assert.equal(res.status, 200);
    });
});

describe("members", () => {
    it("a project admin can add a member, who joins as a plain member", async () => {
        const res = await api
            .post(`${base()}/add-member`)
            .set(auth(pa.token))
            .send({ memberEmail: "outsider@test.local" });
        assert.equal(res.status, 200);
        const added = res.body.data.members.find(
            (m) => m.user === outsider.user._id.toString(),
        );
        assert.equal(added.role, "member");
    });

    it("a plain member cannot add members", async () => {
        const res = await api
            .post(`${base()}/add-member`)
            .set(auth(member.token))
            .send({ memberEmail: "outsider@test.local" });
        assert.equal(res.status, 404);
    });

    it("a project admin can remove a plain member", async () => {
        const res = await api
            .delete(`${base()}/remove-member/${member.user._id}`)
            .set(auth(pa.token));
        assert.equal(res.status, 200);
    });

    it("a project admin cannot remove an admin or another project admin", async () => {
        for (const target of [admin2, pa2]) {
            const res = await api
                .delete(`${base()}/remove-member/${target.user._id}`)
                .set(auth(pa.token));
            assert.equal(res.status, 403, `removing ${target.user.username}`);
        }
    });

    it("removing someone who is not a member returns 404", async () => {
        const res = await api
            .delete(`${base()}/remove-member/${outsider.user._id}`)
            .set(auth(owner.token));
        assert.equal(res.status, 404);
    });

    it("only admins can change roles", async () => {
        const byPa = await api
            .patch(`${base()}/update-member-role/${member.user._id}`)
            .set(auth(pa.token))
            .send({ role: "admin" });
        assert.equal(byPa.status, 403);

        const byAdmin = await api
            .patch(`${base()}/update-member-role/${member.user._id}`)
            .set(auth(admin2.token))
            .send({ role: "project_admin" });
        assert.equal(byAdmin.status, 200);
    });
});

describe("project owner is protected", () => {
    it("another admin cannot remove the owner", async () => {
        const res = await api
            .delete(`${base()}/remove-member/${owner.user._id}`)
            .set(auth(admin2.token));
        assert.equal(res.status, 403);
        assert.equal(res.body.message, "The project owner cannot be removed");
    });

    it("another admin cannot change the owner's role", async () => {
        const res = await api
            .patch(`${base()}/update-member-role/${owner.user._id}`)
            .set(auth(admin2.token))
            .send({ role: "member" });
        assert.equal(res.status, 403);
    });
});

describe("project settings stay admin-only", () => {
    it("a project admin cannot edit the project", async () => {
        const res = await api
            .put(`${base()}/update-project`)
            .set(auth(pa.token))
            .send({ name: "Renamed" });
        assert.equal(res.status, 404);
    });

    it("a project admin cannot delete the project", async () => {
        const res = await api
            .delete(`${base()}/delete-project`)
            .set(auth(pa.token));
        assert.equal(res.status, 403);
    });
});
