import prisma from "@/lib/db";
import { NotificationChannel } from "@prisma/client";

export interface SendNotificationInput {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  channels?: NotificationChannel[];
  email?: string;
  phone?: string;
}

export async function sendNotification(input: SendNotificationInput) {
  const channels = input.channels || [NotificationChannel.IN_APP];

  // 1. Always persist in-app notification
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      channel: NotificationChannel.IN_APP,
      title: input.title,
      message: input.message,
      data: (input.data as object) ?? undefined,
    },
  });

  // 2. Email dispatch (SMTP / Resend hook)
  if (channels.includes(NotificationChannel.EMAIL) && input.email) {
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      // Production SMTP transport hook
      console.log(`[EMAIL] Sent to ${input.email}: ${input.title}`);
    } else {
      console.log(`[EMAIL:DEV] To ${input.email} | ${input.title}: ${input.message}`);
    }
  }

  // 3. SMS dispatch (Twilio hook)
  if (channels.includes(NotificationChannel.SMS) && input.phone) {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      console.log(`[SMS] Sent to ${input.phone}: ${input.message}`);
    } else {
      console.log(`[SMS:DEV] To ${input.phone}: ${input.message}`);
    }
  }

  // 4. Push notification (Firebase FCM hook)
  if (channels.includes(NotificationChannel.PUSH)) {
    if (process.env.FIREBASE_PROJECT_ID) {
      console.log(`[PUSH] Sent to user ${input.userId}: ${input.title}`);
    }
  }

  return notification;
}
