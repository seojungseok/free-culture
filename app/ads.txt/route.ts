import { publisher } from '@/lib/publisher';
export const dynamic = 'force-dynamic';
export function GET() {
  return new Response(publisher
    ? 'google.com, '+publisher+', DIRECT, f08c47fec0942fa0\n'
    : '# No programmatic ad sellers are authorized.\n',
    { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
