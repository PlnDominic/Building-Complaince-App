import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER;

let client: ReturnType<typeof twilio> | null = null;

if (accountSid && authToken) {
  client = twilio(accountSid, authToken);
}

export interface NotificationPayload {
  to: string;
  subject?: string;
  message: string;
  channel: 'email' | 'sms' | 'whatsapp';
}

export async function sendSMS(to: string, message: string): Promise<boolean> {
  if (!client || !twilioPhoneNumber) {
    console.error('Twilio not configured for SMS');
    return false;
  }

  try {
    await client.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: to,
    });
    return true;
  } catch (error) {
    console.error('SMS send error:', error);
    return false;
  }
}

export async function sendWhatsApp(to: string, message: string): Promise<boolean> {
  if (!client || !twilioWhatsAppNumber) {
    console.error('Twilio not configured for WhatsApp');
    return false;
  }

  try {
    await client.messages.create({
      body: message,
      from: `whatsapp:${twilioWhatsAppNumber}`,
      to: `whatsapp:${to}`,
    });
    return true;
  } catch (error) {
    console.error('WhatsApp send error:', error);
    return false;
  }
}

export async function sendEmail(to: string, subject: string, message: string): Promise<boolean> {
  try {
    const response = await fetch('/api/notifications/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, message }),
    });

    return response.ok;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

export async function sendNotification(payload: NotificationPayload): Promise<boolean> {
  switch (payload.channel) {
    case 'sms':
      return sendSMS(payload.to, payload.message);
    case 'whatsapp':
      return sendWhatsApp(payload.to, payload.message);
    case 'email':
      return sendEmail(payload.to, payload.subject || 'Notification', payload.message);
    default:
      return false;
  }
}

export async function notifyParcelUpdate(
  parcelId: string,
  plotNumber: string,
  updateType: string,
  recipientPhone?: string,
  recipientEmail?: string
): Promise<void> {
  const message = `Parcel Update: Plot ${plotNumber} - ${updateType}. Check your dashboard for details.`;

  if (recipientPhone) {
    await sendSMS(recipientPhone, message);
  }

  if (recipientEmail) {
    await sendEmail(recipientEmail, 'Parcel Update Notification', message);
  }
}

export async function notifyComplianceCheck(
  projectId: string,
  status: 'pass' | 'fail',
  recipientPhone?: string,
  recipientEmail?: string
): Promise<void> {
  const message = `Compliance Check ${status === 'pass' ? 'Passed' : 'Failed'} for Project ${projectId}. View details in your dashboard.`;

  if (recipientPhone) {
    await sendWhatsApp(recipientPhone, message);
  }

  if (recipientEmail) {
    await sendEmail(recipientEmail, 'Compliance Check Result', message);
  }
}
