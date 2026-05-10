import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getCandidatesByPosition = async (positionId: number) => {
    const position = await prisma.position.findUnique({
        where: { id: positionId },
        select: { id: true },
    });
    if (!position) return null;

    const applications = await prisma.application.findMany({
        where: { positionId },
        include: {
            candidate: {
                select: { id: true, firstName: true, lastName: true },
            },
            interviewStep: {
                select: { id: true, name: true },
            },
            interviews: {
                select: { score: true },
            },
        },
    });

    return applications.map((application) => {
        const scores = application.interviews
            .map((interview) => interview.score)
            .filter((score): score is number => score !== null && score !== undefined);

        const averageScore =
            scores.length === 0
                ? null
                : scores.reduce((sum, value) => sum + value, 0) / scores.length;

        return {
            applicationId: application.id,
            candidateId: application.candidate.id,
            fullName: `${application.candidate.firstName} ${application.candidate.lastName}`,
            currentInterviewStep: {
                id: application.interviewStep.id,
                name: application.interviewStep.name,
            },
            averageScore,
        };
    });
};
