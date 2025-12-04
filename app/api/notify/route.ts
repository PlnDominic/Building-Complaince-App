import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';
import { requireAuth } from '@/lib/middleware/auth';
import { 
  validateRequiredFields, 
  isValidPhone, 
  isValidEmail, 
  sanitizeString,
  checkRateLimit,
  getClientIP 
} from '@/lib/middleware/validation';
import type { NotificationRequest, NotificationResponse, ApiError } from '@/lib/types/api';

export async function POST(request: NextRequest) {
  try {
    // Strict rate limiting for notifications to prevent abuse
    const clientIP = getClientIP(request);
    const rateLimit = checkRateLimit(`NOTIFY:${clientIP}`, 10, 60000);
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many notification requests. Please try again later.' } as ApiError,
        { status: 429 }
      );
    }

    // Require authentication
    const authResult = await requireAuth(request);
    if (authResult.error) return authResult.error;

    const body: NotificationRequest = await request.json();
    const { to, message, type, subject } = body;

    // Validate required fields
    const { valid, missingFields } = validateRequiredFields(body, ['to', 'message', 'type']);
    if (!valid) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` } as ApiError,
        { status: 400 }
      );
    }

    // Validate notification type
    if (!['sms', 'whatsapp', 'email'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid notification type. Must be: sms, whatsapp, or email' } as ApiError,
        { status: 400 }
      );
    }

    // Sanitize message
    const sanitizedMessage = sanitizeString(message);
    if (!sanitizedMessage) {
      return NextResponse.json(
        { error: 'Message cannot be empty' } as ApiError,
        { status: 400 }
      );
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
    const twilioWhatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER;

    if (!accountSid || !authToken) {
      console.error('Twilio credentials not configured');
      return NextResponse.json(
        { error: 'Notification service not available' } as ApiError,
        { status: 503 }
      );
    }

    const client = twilio(accountSid, authToken);

    if (type === 'sms') {
      // Validate phone number
      if (!isValidPhone(to)) {
        return NextResponse.json(
          { error: 'Invalid phone number format' } as ApiError,
          { status: 400 }
        );
      }

      if (!twilioPhoneNumber) {
        return NextResponse.json(
          { error: 'SMS service not configured' } as ApiError,
          { status: 503 }
        );
      }

      await client.messages.create({
        body: sanitizedMessage,
        from: twilioPhoneNumber,
        to: to,
      });

      return NextResponse.json({ success: true, message: 'SMS sent successfully' } as NotificationResponse);
    } 
    
    else if (type === 'whatsapp') {
      // Validate phone number
      if (!isValidPhone(to)) {
        return NextResponse.json(
          { error: 'Invalid phone number format' } as ApiError,
          { status: 400 }
        );
      }

      if (!twilioWhatsappNumber) {
        return NextResponse.json(
          { error: 'WhatsApp service not configured' } as ApiError,
          { status: 503 }
        );
      }

      await client.messages.create({
        body: sanitizedMessage,
        from: `whatsapp:${twilioWhatsappNumber}`,
        to: `whatsapp:${to}`,
      });

      return NextResponse.json({ success: true, message: 'WhatsApp message sent successfully' } as NotificationResponse);
    } 
    
    else if (type === 'email') {
      // Validate email
      if (!isValidEmail(to)) {
        return NextResponse.json(
          { error: 'Invalid email address format' } as ApiError,
          { status: 400 }
        );
      }

      // Email functionality placeholder - implement with your email service
      console.warn(`Email service not configured. Would send to ${to}:`, {
        subject: subject || 'Notification',
        message: sanitizedMessage,
      });

      return NextResponse.json(
        { 
          success: true, 
          message: 'Email queued (service not configured in development)' 
        } as NotificationResponse
      );
    }

    // This should never be reached due to earlier validation
    return NextResponse.json(
      { error: 'Invalid notification type' } as ApiError,
      { status: 400 }
    );

  } catch (error: unknown) {
    console.error('Notification API error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        error: process.env.NODE_ENV === 'production' 
          ? 'Failed to send notification' 
          : errorMessage 
      } as ApiError,
      { status: 500 }
    );
  }
}
