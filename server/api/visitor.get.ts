import { createHash } from 'node:crypto';
import type { H3Event } from 'h3';

function extractClientIp(event: H3Event): string {
  const cfIp = getRequestHeader(event, 'cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  const forwarded = getRequestHeader(event, 'x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  const realIp = getRequestHeader(event, 'x-real-ip');
  if (realIp) return realIp.trim();

  return event.node.req.socket?.remoteAddress || '127.0.0.1';
}

function maskIpLabel(ip: string): string {
  if (ip === '127.0.0.1' || ip === '::1') return 'Local';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.x.x`;
  }
  return ip.slice(0, 10);
}

export default defineEventHandler((event) => {
  const ip = extractClientIp(event);
  const visitorId = 'ip-' + createHash('sha256').update(`vinalens:${ip}`).digest('hex').slice(0, 12);
  return {
    visitorId,
    ipLabel: maskIpLabel(ip),
  };
});
