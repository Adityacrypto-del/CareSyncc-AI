import { NextResponse } from 'next/server';
import { getAuditLogs } from '@/services/observer';

export async function GET() {
  return NextResponse.json(getAuditLogs());
}
