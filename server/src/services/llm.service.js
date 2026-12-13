import groq from "../config/groq.js";
import { projectRiskPrompt } from "../prompts/projectRisk.prompt.js";

export const generateProjectInsight = async ({ projectName, risks }) => {
    if (risks.length === 0) {
        return "Project is healthy. No significant execution risks detected.";
    }

    const prompt = projectRiskPrompt({
        projectName,
        risks,
    });

    const completion = await groq.chat.completions.create({
        // Groq retires models; override with GROQ_MODEL without a code change.
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
    });

    if (!completion || !completion.choices) {
        throw new Error("Invalid Groq response");
    }
    // console.log("LLM Completion:", completion);

    return completion.choices[0].message.content;
};
