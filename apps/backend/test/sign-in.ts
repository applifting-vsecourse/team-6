import { createHmac, randomBytes } from 'node:crypto';
import { PrismaService } from '@/core/prisma/prisma.service';

export type SignedInUser = { id: string; cookie: string };

// Sign-up and sign-in are rate limited (5 and 10 a minute), so sessions are written
// straight to the database with the cookie BetterAuth signs: HMAC-SHA256 over the token.
export const signedInUser = async (
  prisma: PrismaService,
  id: string,
  onboarded = true,
): Promise<SignedInUser> => {
  const now = new Date();
  const user = await prisma.user.create({
    data: {
      id,
      name: id,
      email: `${id}@example.com`,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    },
  });
  const token = randomBytes(24).toString('hex');
  await prisma.session.create({
    data: {
      id: `${id}-session`,
      token,
      userId: user.id,
      expiresAt: new Date(now.getTime() + 86_400_000),
      createdAt: now,
      updatedAt: now,
    },
  });
  if (onboarded) {
    await prisma.profile.create({
      data: { userId: user.id, onboardingCompletedAt: now },
    });
  }
  const signature = createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? '')
    .update(token)
    .digest('base64');
  return {
    id: user.id,
    cookie: `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`,
  };
};
