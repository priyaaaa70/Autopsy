// Shared setup for the API tests.
// Starts an in-memory MongoDB, sets test env vars, then loads the real app.
// Each *.test.js file runs in its own process, so each gets its own database.
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";

let mongod;

export const setupTestApp = async () => {
    mongod = await MongoMemoryServer.create();

    // Must be set before the app is imported (config reads them at load time).
    // dotenv never overrides variables that are already set, so a local
    // server/.env cannot point the tests at a real database.
    process.env.MONGO_URI = mongod.getUri();
    process.env.ACCESS_TOKEN_SECRET = "test-access-secret";
    process.env.ACCESS_TOKEN_EXPIRY = "15m";
    process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret";
    process.env.REFRESH_TOKEN_EXPIRY = "1d";
    process.env.GROQ_API_KEY = "test-key-not-used";
    process.env.NODE_ENV = "test";
    process.env.DOTENV_CONFIG_QUIET = "true";

    const { default: app } = await import("../src/app.js");
    const { default: connectDB } = await import("../src/config/db.js");
    await connectDB();

    return request(app);
};

export const teardownTestApp = async () => {
    await mongoose.disconnect();
    await mongod?.stop();
};

export const clearDatabase = async () => {
    await mongoose.connection.db.dropDatabase();
};

// ---- seed helpers -------------------------------------------------------

export const models = async () => ({
    User: (await import("../src/models/User.models.js")).User,
    Project: (await import("../src/models/Project.models.js")).default,
    Task: (await import("../src/models/Task.models.js")).default,
    RiskSignal: (await import("../src/models/RiskSignal.models.js")).default,
});

// Verified by default, because login requires it
export const createUser = async (username, { verified = true } = {}) => {
    const { User } = await models();
    const user = await User.create({
        username,
        email: `${username}@test.local`,
        password: "Passw0rd!x",
        isEmailVerified: verified,
    });
    return { user, token: user.generateAccessToken() };
};

export const createProject = async (owner, { members = [], ...data } = {}) => {
    const { Project } = await models();
    return Project.create({
        name: "Test project",
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        owner: owner._id,
        members: [
            { user: owner._id, role: "admin" },
            ...members.map((u) => ({ user: u._id, role: "member" })),
        ],
        ...data,
    });
};

export const createTask = async (project, owner, data = {}) => {
    const { Task } = await models();
    return Task.create({
        project: project._id,
        owner: owner._id,
        title: "Test task",
        ...data,
    });
};

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
