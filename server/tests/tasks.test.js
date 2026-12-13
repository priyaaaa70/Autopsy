// Task CRUD, validation, permissions, and the risk rules that run on update.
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
    daysAgo,
} from "./helpers.js";

let api;
let alice, bob, carol, project;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(async () => {
    await clearDatabase();
    alice = await createUser("alice"); // admin of `project`
    bob = await createUser("bob"); // member of `project`
    carol = await createUser("carol"); // not in `project`
    project = await createProject(alice.user, { members: [bob.user] });
});

const setStatus = (who, task, status) =>
    api
        .patch(`/api/tasks/${project._id}/${task._id}/update-status`)
        .set(auth(who.token))
        .send({ status });

describe("create task", () => {
    it("accepts the form's defaults (empty dueDate) and starts as Todo", async () => {
        const res = await api
            .post(`/api/tasks/${project._id}/create-task`)
            .set(auth(alice.token))
            .send({
                title: "Write docs",
                description: "",
                priority: "High",
                dueDate: "",
                assignees: [bob.user._id],
            });
        assert.equal(res.status, 201);
        assert.equal(res.body.data.status, "Todo");
        assert.equal(res.body.data.priority, "High");
    });

    it("rejects a missing title", async () => {
        const res = await api
            .post(`/api/tasks/${project._id}/create-task`)
            .set(auth(alice.token))
            .send({ title: "  " });
        assert.equal(res.status, 422);
    });

    it("rejects an unknown priority", async () => {
        const res = await api
            .post(`/api/tasks/${project._id}/create-task`)
            .set(auth(alice.token))
            .send({ title: "T", priority: "Urgent" });
        assert.equal(res.status, 422);
    });

    it("rejects assignees that are not user IDs", async () => {
        const res = await api
            .post(`/api/tasks/${project._id}/create-task`)
            .set(auth(alice.token))
            .send({ title: "T", assignees: [{ _id: bob.user._id }] });
        assert.equal(res.status, 422);
    });

    it("only admins can create tasks", async () => {
        const res = await api
            .post(`/api/tasks/${project._id}/create-task`)
            .set(auth(bob.token))
            .send({ title: "T" });
        assert.equal(res.status, 403);
    });
});

describe("read tasks", () => {
    it("members can list tasks", async () => {
        await createTask(project, alice.user);
        const res = await api
            .get(`/api/tasks/${project._id}/get-tasks`)
            .set(auth(bob.token));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.tasks.length, 1);
    });

    it("non-members cannot", async () => {
        const res = await api
            .get(`/api/tasks/${project._id}/get-tasks`)
            .set(auth(carol.token));
        assert.equal(res.status, 403);
    });
});

describe("update status", () => {
    it("a member can move a task to In Progress", async () => {
        const task = await createTask(project, alice.user);
        const res = await setStatus(bob, task, "In Progress");
        assert.equal(res.status, 200);
        assert.equal(res.body.data.status, "In Progress");
        assert.equal(res.body.data.statusChanges, 1);
    });

    it("rejects status values outside Todo / In Progress / Done", async () => {
        const task = await createTask(project, alice.user);
        const res = await setStatus(bob, task, "completed");
        assert.equal(res.status, 422);
    });

    it("non-members cannot change status", async () => {
        const task = await createTask(project, alice.user);
        const res = await setStatus(carol, task, "Done");
        assert.equal(res.status, 403);
    });
});

describe("risk rules on update", () => {
    it("an overdue open task gets an OVERDUE risk", async () => {
        const { RiskSignal } = await models();
        const task = await createTask(project, alice.user, {
            dueDate: daysAgo(3),
        });

        const res = await setStatus(alice, task, "In Progress");

        assert.equal(res.status, 200);
        const risk = await RiskSignal.findOne({ task: task._id });
        assert.equal(risk?.type, "OVERDUE");
    });

    it("finishing an overdue task does not create a risk", async () => {
        const { RiskSignal } = await models();
        const task = await createTask(project, alice.user, {
            dueDate: daysAgo(3),
        });

        await setStatus(alice, task, "Done");

        assert.equal(await RiskSignal.countDocuments({ task: task._id }), 0);
    });

    it("three status changes create a STATUS_FLAPPING risk", async () => {
        const { RiskSignal } = await models();
        const task = await createTask(project, alice.user);

        for (const status of ["In Progress", "Todo", "In Progress"]) {
            await setStatus(alice, task, status);
        }

        const types = (await RiskSignal.find({ task: task._id })).map(
            (r) => r.type,
        );
        assert.deepEqual(types, ["STATUS_FLAPPING"]);
    });
});

describe("delete task", () => {
    it("cannot delete another project's task through your own project", async () => {
        const { Task } = await models();
        const otherProject = await createProject(carol.user);
        const otherTask = await createTask(otherProject, carol.user);

        // alice is admin of `project`, and puts carol's task ID in its URL
        const res = await api
            .delete(`/api/tasks/${project._id}/${otherTask._id}/delete-task`)
            .set(auth(alice.token));

        assert.equal(res.status, 404);
        assert.ok(await Task.findById(otherTask._id));
    });

    it("deleting a task also removes its risks", async () => {
        const { Task, RiskSignal } = await models();
        const task = await createTask(project, alice.user, {
            dueDate: daysAgo(3),
        });
        await setStatus(alice, task, "In Progress"); // creates an OVERDUE risk

        const res = await api
            .delete(`/api/tasks/${project._id}/${task._id}/delete-task`)
            .set(auth(alice.token));

        assert.equal(res.status, 200);
        assert.equal(await Task.findById(task._id), null);
        assert.equal(await RiskSignal.countDocuments({ task: task._id }), 0);
    });
});

describe("update task fields", () => {
    const update = (task, body) =>
        api
            .put(`/api/tasks/${project._id}/${task._id}/update-task`)
            .set(auth(alice.token))
            .send(body);

    it("can clear the description and the due date", async () => {
        const task = await createTask(project, alice.user, {
            description: "old text",
            dueDate: new Date("2027-01-01"),
        });

        // What the edit form sends after both fields are emptied
        const res = await update(task, {
            title: "Test task",
            description: "",
            priority: "Medium",
            dueDate: "",
            assignees: [],
        });

        assert.equal(res.status, 200);
        assert.equal(res.body.data.description, "");
        assert.equal(res.body.data.dueDate, null);
    });

    it("keeps fields that are not sent", async () => {
        const task = await createTask(project, alice.user, {
            description: "keep me",
            priority: "High",
            assignees: [bob.user._id],
        });

        const res = await update(task, { title: "Renamed" });

        assert.equal(res.status, 200);
        assert.equal(res.body.data.title, "Renamed");
        assert.equal(res.body.data.description, "keep me");
        assert.equal(res.body.data.priority, "High");
        assert.equal(res.body.data.assignees.length, 1);
    });

    it("can remove all assignees", async () => {
        const task = await createTask(project, alice.user, {
            assignees: [bob.user._id],
        });
        const res = await update(task, { assignees: [] });
        assert.equal(res.status, 200);
        assert.deepEqual(res.body.data.assignees, []);
    });

    it("removing the due date resolves an open OVERDUE risk", async () => {
        const { RiskSignal } = await models();
        const task = await createTask(project, alice.user, {
            dueDate: daysAgo(3),
        });
        await setStatus(alice, task, "In Progress"); // creates the OVERDUE risk

        await update(task, { dueDate: "" });

        const risk = await RiskSignal.findOne({ task: task._id, type: "OVERDUE" });
        assert.equal(risk.status, "resolved");
    });

    it("still rejects an empty title", async () => {
        const task = await createTask(project, alice.user);
        const res = await update(task, { title: "" });
        assert.equal(res.status, 422);
    });
});
