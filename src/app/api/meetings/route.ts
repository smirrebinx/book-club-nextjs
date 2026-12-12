import { NextResponse } from 'next/server';

import { requireApproved, requireAdmin } from '@/lib/auth-helpers';
import { toSafeErrorMessage, UserFacingError } from '@/lib/errors';
import { createContextLogger } from '@/lib/logger';
import connectDB from '@/lib/mongodb';
import { createRateLimitMiddleware } from '@/lib/rateLimit';
import { createMeetingSchema } from '@/lib/validations/meetings';
import Meeting from '@/models/Meeting';

import type { NextRequest } from 'next/server';

const logger = createContextLogger('API/Meetings');
const rateLimitMiddleware = createRateLimitMiddleware({
  limit: 50,
  windowMs: 60000 // 50 requests per minute
});

// GET /api/meetings - Get all meetings (approved users can view)
export async function GET() {
  try {
    await requireApproved();

    await connectDB();
    const meetings = await Meeting.find({}).sort({ date: -1 });

    return NextResponse.json({
      success: true,
      data: meetings,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: toSafeErrorMessage(error, 'Failed to fetch meetings') },
      { status: error instanceof UserFacingError ? 403 : 500 }
    );
  }
}

// POST /api/meetings - Create a new meeting (admin only)
export async function POST(request: NextRequest) {
  try {
    // Apply rate limiting
    const rateLimit = rateLimitMiddleware(request.headers);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'För många förfrågningar. Försök igen senare.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimit.limit.toString(),
            'X-RateLimit-Remaining': rateLimit.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimit.resetAt).toISOString(),
          }
        }
      );
    }

    await requireAdmin();

    logger.debug('POST /api/meetings - Connecting to database...');
    await connectDB();
    logger.debug('POST /api/meetings - Database connected');

    // Validate with Zod: unknown keys are stripped and field formats enforced
    const parsed = createMeetingSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: toSafeErrorMessage(parsed.error, 'Ogiltig mötesdata') },
        { status: 400 }
      );
    }
    const body = parsed.data;

    // This endpoint additionally requires id, book and additionalInfo
    if (!body.id || !body.date || !body.time || !body.location || !body.book || !body.additionalInfo) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields',
        },
        { status: 400 }
      );
    }

    logger.debug('POST /api/meetings - Creating meeting with ID:', body.id);
    const meeting = await Meeting.create(body);
    logger.debug('POST /api/meetings - Meeting created successfully');

    return NextResponse.json(
      {
        success: true,
        data: meeting,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    // Handle duplicate key error
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          error: 'A meeting with this ID already exists',
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: toSafeErrorMessage(error, 'Kunde inte skapa möte') },
      { status: error instanceof UserFacingError ? 403 : 500 }
    );
  }
}
