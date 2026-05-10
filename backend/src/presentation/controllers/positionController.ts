import { Request, Response } from 'express';
import { getCandidatesByPosition } from '../../application/services/positionService';

export const getCandidatesByPositionController = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid position ID format' });
        }
        const candidates = await getCandidatesByPosition(id);
        if (candidates === null) {
            return res.status(404).json({ error: 'Position not found' });
        }
        return res.status(200).json(candidates);
    } catch (error) {
        console.error('Error retrieving candidates for position:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};
