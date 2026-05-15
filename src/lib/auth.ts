import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@/lib/prisma';
import { Resend } from 'resend';
import { getResetPasswordEmailHtml } from '@/emails/reset-password';

// Only initialize Resend if the API key is present (prevents build errors in GitHub Actions)
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function normalizeOrigin(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  const hasDoubleQuotes =
    trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2;
  const hasSingleQuotes =
    trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2;

  const unquoted = hasDoubleQuotes || hasSingleQuotes ? trimmed.slice(1, -1) : trimmed;
  return unquoted.replace(/\/$/, '');
}

function extractOrigin(url: string | undefined) {
  const normalizedUrl = normalizeOrigin(url);
  if (!normalizedUrl) {
    return undefined;
  }

  try {
    return new URL(normalizedUrl).origin;
  } catch {
    return undefined;
  }
}

function getRequestHostOrigin(request?: Request) {
  if (!request) {
    return undefined;
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const host = forwardedHost || request.headers.get('host');
  if (!host) {
    return undefined;
  }

  const forwardedProto = request.headers.get('x-forwarded-proto');
  const protocol =
    forwardedProto ||
    (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');

  return `${protocol}://${host}`;
}

function collectStaticTrustedOrigins() {
  const originSet = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://*.vercel.app',
  ]);

  const betterAuthUrlOrigin = extractOrigin(process.env.BETTER_AUTH_URL);
  if (betterAuthUrlOrigin) {
    originSet.add(betterAuthUrlOrigin);
  }

  const vercelDeploymentOrigin = extractOrigin(
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined
  );
  if (vercelDeploymentOrigin) {
    originSet.add(vercelDeploymentOrigin);
  }

  const vercelProductionOrigin = extractOrigin(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined
  );
  if (vercelProductionOrigin) {
    originSet.add(vercelProductionOrigin);
  }

  const extraOrigins = process.env.BETTER_AUTH_TRUSTED_ORIGINS
    ?.split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter((origin): origin is string => Boolean(origin));

  extraOrigins?.forEach((origin) => originSet.add(origin));

  return Array.from(originSet);
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url, token }) => {
      if (!resend) {
        console.warn(`[Mail Dev] No Resend API key found. Reset token: ${token}`);
        return;
      }
      try {
        const resetHtml = getResetPasswordEmailHtml({
          userName: user.name || 'Chef',
          resetUrl: url,
        });
        await resend.emails.send({
          from: 'Recipe Browser <onboarding@resend.dev>',
          to: user.email,
          subject: 'Reset your Recipe Browser password',
          html: resetHtml,
        });
      } catch (error) {
        console.error("Failed to send password reset email via Resend:", error);
      }
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      if (!resend) {
        console.warn(`[Mail Dev] No Resend API key found. Verif url: ${url}`);
        return;
      }
      try {
        await resend.emails.send({
          from: 'Recipe Browser <onboarding@resend.dev>',
          to: user.email,
          subject: 'Verify your Recipe Browser email address',
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
              <h2>Welcome to Recipe Browser!</h2>
              <p>Hi ${user.name || 'Chef'},</p>
              <p>Please verify your email address by clicking the button below:</p>
              <a href="${url}" style="display: inline-block; padding: 12px 24px; background-color: #059669; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">
                Verify Email
              </a>
              <p style="margin-top: 24px; color: #666; font-size: 14px;">
                If you didn't request this, you can safely ignore this email.
              </p>
            </div>
          `,
        });
      } catch (error) {
        console.error("Failed to send verification email via Resend:", error);
      }
    },
  },
  trustedOrigins: async (request) => {
    const originSet = new Set(collectStaticTrustedOrigins());
    const requestOrigin = getRequestHostOrigin(request);

    if (requestOrigin) {
      originSet.add(requestOrigin);
    }

    return Array.from(originSet);
  },
});
