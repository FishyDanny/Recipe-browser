interface ResetPasswordEmailProps {
  userName: string;
  resetUrl: string;
}

export function getResetPasswordEmailHtml(props: ResetPasswordEmailProps): string {
  const { userName, resetUrl } = props;

  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Reset Your Password</h2>
      <p>Hi ${userName},</p>
      <p>We received a request to reset your password. Click the button below to set a new password:</p>
      <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #059669; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">
        Reset Password
      </a>
      <p style="margin-top: 24px; color: #666; font-size: 14px;">
        This link will expire shortly. If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;
}
