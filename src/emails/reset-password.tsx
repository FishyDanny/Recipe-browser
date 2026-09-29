interface ResetPasswordEmailProps {
  userName: string;
  resetUrl: string;
}

/** Escapes text for use in email HTML, since names are chosen by users. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getResetPasswordEmailHtml(props: ResetPasswordEmailProps): string {
  const userName = escapeHtml(props.userName);
  const resetUrl = escapeHtml(props.resetUrl);

  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Reset your password</h2>
      <p>Hi ${userName},</p>
      <p>We received a request to reset your password. Click the button below to set a new password:</p>
      <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #b8472b; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">
        Reset password
      </a>
      <p style="margin-top: 24px; color: #666; font-size: 14px;">
        This link will expire shortly. If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;
}
