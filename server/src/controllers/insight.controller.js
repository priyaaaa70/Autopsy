import { getProjectForMember } from "../utils/project-access.js";
import RiskSignal from "../models/RiskSignal.models.js";
import { getOrGenerateInsight } from "../services/insight.service.js";
import { ApiResponse } from "../utils/api-response.js";
import asyncHandler from "../utils/async-handler.js";

export const getProjectInsight = asyncHandler(async (req, res) => {
    // Members only: this endpoint spends Groq quota
    const project = await getProjectForMember(
        req.params.projectId,
        req.user._id,
    );

    const risks = await RiskSignal.find({
        project: project._id,
    });

    const insight = await getOrGenerateInsight({
        project,
        risks,
    });

    res.status(200).json(
        new ApiResponse(
            200,
            {
                project: project.name,
                insight,
                signals: risks.length,
            },
            "Project insight generated successfully",
        ),
    );
});
