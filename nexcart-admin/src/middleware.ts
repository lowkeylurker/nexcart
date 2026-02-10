import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Paths that don't require authentication
const publicPaths = ['/login', '/forgot-password'];

// Simple base64 decode for JWT payload (works in Edge runtime)
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    // Base64 URL decode
    const payload = parts[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    
    const decoded = atob(payload);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Check if the path is public
  const isPublicPath = publicPaths.some(path => pathname.startsWith(path));
  
  // Get the admin token from cookies
  const token = request.cookies.get('admin_token')?.value;
  
  // If user is not logged in and trying to access protected route
  if (!token && !isPublicPath) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }
  
  // If user is logged in, verify they have ADMIN role
  if (token && !isPublicPath) {
    const payload = decodeJwtPayload(token);
    
    if (!payload) {
      // Invalid token, redirect to login
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('admin_token');
      return response;
    }
    
    // Check if user has ADMIN role
    const role = payload.role as string | undefined;
    if (role !== 'ADMIN') {
      // User doesn't have admin privileges
      const response = NextResponse.redirect(new URL('/login?error=unauthorized', request.url));
      response.cookies.delete('admin_token');
      return response;
    }
    
    // Check if token is expired
    const exp = payload.exp as number | undefined;
    if (exp && exp * 1000 < Date.now()) {
      // Token expired
      const response = NextResponse.redirect(new URL('/login?error=expired', request.url));
      response.cookies.delete('admin_token');
      return response;
    }
  }
  
  // If user is logged in and trying to access login page, redirect to dashboard
  if (token && isPublicPath) {
    const payload = decodeJwtPayload(token);
    if (payload?.role === 'ADMIN') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
