import { NextApiRequest, NextApiResponse } from 'next';
import { ensureDatabaseConfigured, handleDbError, prisma } from '../../../../lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawUserId = req.headers['user-id'];
  const userId = (Array.isArray(rawUserId) ? rawUserId[0] : rawUserId)?.trim();
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!ensureDatabaseConfigured(res)) return;

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({ email: user.email, name: user.name });
  } catch (err) {
    return handleDbError(res, err, 'Failed to load user profile');
  }
}
