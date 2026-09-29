import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@/lib/prisma';
import { Resend } from 'resend';
import { escapeHtml, getResetPasswordEmailHtml } from '@/emails/reset-password';

// Only initialize Resend if the API key is present (prevents build errors in GitHub Actions)
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Resend's shared onboarding@resend.dev sender only delivers to the Resend
// account owner, so real mail needs a verified domain set in EMAIL_FROM.
const EMAIL_FROM = process.env.EMAIL_FROM || 'RecipeBrowser <onboarding@resend.dev>';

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

function collectStaticTrustedOrigins() {
  // Only exact origins. A wildcard such as https://*.vercel.app would let any
  // site deployed on that platform pass the CSRF origin check.
  const originSet = new Set<string>();
  if (process.env.NODE_ENV !== 'production') {
    originSet.add('http://localhost:3000');
    originSet.add('http://127.0.0.1:3000');
  }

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
    .filter((origin): origin is string => typeof origin === 'string' && origin.length > 0 && !origin.includes('*'));

  extraOrigins?.forEach((origin) => originSet.add(origin));

  return Array.from(originSet);
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Turn on once a verified email sender is configured, so paying users can always get back in.
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === 'true',
    sendResetPassword: async ({ user, url }) => {
      if (!resend) {
        // Never log the token or link: anyone reading the logs could take over the account.
        console.warn('[mail] RESEND_API_KEY is not set, so the password reset email was not sent.');
        return;
      }
      try {
        const resetHtml = getResetPasswordEmailHtml({
          userName: user.name || 'there',
          resetUrl: url,
        });
        await resend.emails.send({
          from: EMAIL_FROM,
          to: user.email,
          subject: 'Reset your RecipeBrowser password',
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
        console.warn('[mail] RESEND_API_KEY is not set, so the verification email was not sent.');
        return;
      }
      try {
        await resend.emails.send({
          from: EMAIL_FROM,
          to: user.email,
          subject: 'Confirm your RecipeBrowser email address',
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
              <h2>Welcome to RecipeBrowser</h2>
              <p>Hi ${escapeHtml(user.name || 'there')},</p>
              <p>Please verify your email address by clicking the button below:</p>
              <a href="${escapeHtml(url)}" style="display: inline-block; padding: 12px 24px; background-color: #b8472b; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">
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
  // Built once from configuration. The request's own Host or X-Forwarded-Host
  // header is not trusted, because a client can set it.
  trustedOrigins: collectStaticTrustedOrigins(),
  // Better Auth limits sign-in, sign-up and password reset attempts (on in
  // production by default). Counting in the database keeps those limits
  // across server instances and restarts instead of per process.
  rateLimit: {
    storage: 'database',
    modelName: 'rateLimit',
  },
});
