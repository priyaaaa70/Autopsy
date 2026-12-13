// Risk and insight endpoints: members only, and the health score.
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
let alice, carol;
let myProject, otherProject, myTask, otherTask, myRisk, otherRisk;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(async () => {
    await clearDatabase();
    const { RiskSignal } = await models();

    alice = await createUser("alice");
    carol = await createUser("carol");
    myProject = await createProject(alice.user);
    otherProject = await createProject(carol.user);
    myTask = await createTask(myProject, alice.user);
    otherTask = await createTask(otherProject, carol.user);

    const risk = (project, task) =>
        RiskSignal.create({
            project: project._id,
            task: task._id,
            type: "STAGNATION",
            severity: 3,
            message: "untouched",
        });
    myRisk = await risk(myProject, myTask);
    otherRisk = await risk(otherProject, otherTask);
});

const projectEndpoints = [
    "get-project-risks",
    "get-timeline",
    "get-top-risk-tasks",
    "get-project-health",
];

describe("project risk endpoints are members only", () => {
    for (const endpoint of projectEndpoints) {
        it(`${endpoint}: 200 for a member, 404 for anyone else`, async () => {
            const mine = await api
                .get(`/api/risks/${myProject._id}/${endpoint}`)
                .set(auth(alice.token));
            assert.equal(mine.status, 200);

            const theirs = await api
                .get(`/api/risks/${otherProject._id}/${endpoint}`)
                .set(auth(alice.token));
            assert.equal(theirs.status, 404);
        });
    }
});

describe("task risks", () => {
    it("returns risks for a task in your project", async () => {
        const res = await api
            .get(`/api/risks/tasks/${myTask._id}/get-task-risks`)
            .set(auth(alice.token));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.totalRisks, 1);
    });

    it("returns 404 for a task in someone else's project", async () => {
        const res = await api
            .get(`/api/risks/tasks/${otherTask._id}/get-task-risks`)
            .set(auth(alice.token));
        assert.equal(res.status, 404);
    });
});

describe("resolve risk", () => {
    it("a member can resolve their project's risk", async () => {
        const res = await api
            .put(`/api/risks/${myRisk._id}/resolve-risk`)
            .set(auth(alice.token));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.risk.status, "resolved");
    });

    it("cannot resolve a risk in someone else's project", async () => {
        const { RiskSignal } = await models();
        const res = await api
            .put(`/api/risks/${otherRisk._id}/resolve-risk`)
            .set(auth(alice.token));
        assert.equal(res.status, 404);
        assert.equal((await RiskSignal.findById(otherRisk._id)).status, "open");
    });
});

describe("project health", () => {
    it("scores a project with no open risks as healthy", async () => {
        await api
            .put(`/api/risks/${myRisk._id}/resolve-risk`)
            .set(auth(alice.token));

        const res = await api
            .get(`/api/risks/${myProject._id}/get-project-health`)
            .set(auth(alice.token));
        assert.equal(res.status, 200);
        assert.equal(res.body.data.activeSignals, 0);
        assert.equal(res.body.data.projectHealthScore, 0);
        assert.equal(res.body.data.insightMessage, "Project is healthy");
    });
});

describe("AI insights", () => {
    it("returns 404 for someone else's project (no LLM call)", async () => {
        const res = await api
            .get(`/api/insights/${otherProject._id}`)
            .set(auth(alice.token));
        assert.equal(res.status, 404);
    });

    it("a project with no risks gets the healthy message without calling the LLM", async () => {
        const empty = await createProject(alice.user, { name: "Empty" });
        const res = await api
            .get(`/api/insights/${empty._id}`)
            .set(auth(alice.token));
        assert.equal(res.status, 200);
        assert.match(res.body.data.insight, /healthy/i);
        assert.equal(res.body.data.signals, 0);
    });
});
