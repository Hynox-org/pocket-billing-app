import { NextResponse, type NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  if (process.env.NODE_ENV !== 'production') {
    const time = new Date().toISOString().slice(11, 23);
    const search = req.nextUrl.search || '';
    console.log(`[${time}] [API] -> ${req.method} ${req.nextUrl.pathname}${search}`);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
