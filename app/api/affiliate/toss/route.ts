// Preserve old clients' response shape without publishing any commercial destinations.
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({ products: [] }, { headers: {
    'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'
  } });
}
