// Stagnation detection: tasks are re-checked when a project's risks are read.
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
let alice, project;

before(async () => {
    api = await setupTestApp();
});
after(teardownTestApp);
beforeEach(async () => {
    await clearDatabase();
    alice = await createUser("alice");
    project = await createProject(alice.user);
});

// A task nobody has touched for `days` days
const staleTask = (days, data = {}) =>
    createTask(project, alice.user, {
        lastActivityAt: daysAgo(days),
        updatedAt: daysAgo(days),
        ...data,
    });

const readHealth = () =>
    api
        .get(`/api/risks/${project._id}/get-project-health`)
        .set(auth(alice.token));

// Lets the next read re-check the project (normally at most every 5 minutes)
const allowReevaluation = async () => {
    const { Project } = await models();
    await Project.updateOne(
        { _id: project._id },
        { $unset: { risksEvaluatedAt: "" } },
    );
};

const openSignals = async (task, type = "STAGNATION") => {
    const { RiskSignal } = await models();
    return RiskSignal.find({ task: task._id, type, status: "open" });
};

describe("detection", () => {
    it("reading project risks flags a task untouched for more than 3 days", async () => {
        const task = await staleTask(5);

        const res = await readHealth();

        assert.equal(res.status, 200);
        assert.equal(res.body.data.typeBreakdown.STAGNATION, 1);
        const [signal] = await openSignals(task);
        assert.match(signal.message, /not been updated for 5\.\d days/);
    });

    it("does not flag recent or finished tasks", async () => {
        const recent = await staleTask(2);
        const done = await staleTask(10, { status: "Done" });

        await readHealth();

        assert.equal((await openSignals(recent)).length, 0);
        assert.equal((await openSignals(done)).length, 0);
    });

    it("the risk list and AI insight endpoints also detect it", async () => {
        const task = await staleTask(5);

        const res = await api
            .get(`/api/risks/${project._id}/get-project-risks`)
            .set(auth(alice.token));

        assert.equal(res.status, 200);
        assert.equal(res.body.data.risks[0]?.type, "STAGNATION");
        assert.equal((await openSignals(task)).length, 1);
    });
});

describe("safe to run repeatedly", () => {
    it("parallel reads (like the Risks page) create exactly one signal", async () => {
        const task = await staleTask(5);
        const endpoints = [
            "get-project-risks",
            "get-project-health",
            "get-top-risk-tasks",
            "get-timeline",
        ];

        const responses = await Promise.all(
            endpoints.map((e) =>
                api
                    .get(`/api/risks/${project._id}/${e}`)
                    .set(auth(alice.token)),
            ),
        );

        assert.deepEqual(
            responses.map((r) => r.status),
            [200, 200, 200, 200],
        );
        assert.equal((await openSignals(task)).length, 1);
    });

    it("re-evaluating does not raise the severity", async () => {
        const task = await staleTask(5, { dueDate: daysAgo(4) });

        await readHealth();
        const before = (await openSignals(task))[0].severity;
        for (let i = 0; i < 3; i++) {
            await allowReevaluation();
            await readHealth();
        }

        assert.equal((await openSignals(task))[0].severity, before);
    });

    it("severity is always a whole number from 1 to 5", async () => {
        // 6 open tasks for one owner triggers the 1.2 load multiplier
        const tasks = [];
        for (let i = 0; i < 6; i++) {
            tasks.push(await staleTask(20, { dueDate: daysAgo(15) }));
        }

        await readHealth();

        const { RiskSignal } = await models();
        const severities = (await RiskSignal.find({})).map((r) => r.severity);
        assert.ok(severities.length > 0);
        for (const s of severities) {
            assert.ok(Number.isInteger(s) && s >= 1 && s <= 5, `severity ${s}`);
        }
    });

    it("re-checks at most once per interval", async () => {
        await readHealth();
        const task = await staleTask(5); // appears after the first check

        await readHealth();
        assert.equal((await openSignals(task)).length, 0, "within interval");

        await allowReevaluation();
        await readHealth();
        assert.equal((await openSignals(task)).length, 1, "after interval");
    });
});

describe("resolution", () => {
    it("working on the task resolves its stagnation signal automatically", async () => {
        const task = await staleTask(5);
        await readHealth();

        const res = await api
            .patch(`/api/tasks/${project._id}/${task._id}/update-status`)
            .set(auth(alice.token))
            .send({ status: "In Progress" });

        assert.equal(res.status, 200);
        assert.equal((await openSignals(task)).length, 0);
        const { RiskSignal } = await models();
        const resolved = await RiskSignal.findOne({ task: task._id });
        assert.equal(resolved.status, "resolved");
        assert.equal(resolved.autoResolved, true);
    });

    it("a risk the user dismissed is not raised again while the task is unchanged", async () => {
        const task = await staleTask(5);
        await readHealth();
        const [signal] = await openSignals(task);

        await api
            .put(`/api/risks/${signal._id}/resolve-risk`)
            .set(auth(alice.token));
        await allowReevaluation();
        await readHealth();

        assert.equal((await openSignals(task)).length, 0);
    });

    it("is raised again if the task went stale after the dismissal", async () => {
        const { RiskSignal } = await models();
        // Dismissed 10 days ago; the task's last activity was 5 days ago
        const task = await staleTask(5);
        await RiskSignal.create({
            project: project._id,
            task: task._id,
            type: "STAGNATION",
            severity: 3,
            message: "old",
            status: "resolved",
            resolvedAt: daysAgo(10),
        });

        await readHealth();

        assert.equal((await openSignals(task)).length, 1);
    });
});
