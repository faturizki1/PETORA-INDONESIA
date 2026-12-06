import { Resend } from "resend";
import { z } from "zod";

const emailConfigurationSchema = z.object({
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM_EMAIL: z.string().min(1),
});

export type AuthEmailMessage = {
  to: string;
  subject: string;
  actionUrl: string;
  body: string;
};

export async function sendAuthEmail(message: AuthEmailMessage): Promise<void> {
  const { RESEND_API_KEY, RESEND_FROM_EMAIL } =
    emailConfigurationSchema.parse(process.env);
  const { error } = await new Resend(RESEND_API_KEY).emails.send({
    from: RESEND_FROM_EMAIL,
    to: message.to,
    subject: message.subject,
    text: `${message.body}\n\n${message.actionUrl}`,
  });

  if (error) {
    throw new Error(`Pengiriman email gagal: ${error.message}`);
  }
}
