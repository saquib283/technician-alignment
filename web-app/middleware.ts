import { NextResponse } from 'next/server';
import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';
import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

const { auth } = NextAuth(authConfig);
const intlMiddleware = createMiddleware(routing);

// Role → allowed route prefixes
const ROLE_ROUTES: Record<string, string[]> = {
  admin: [
    '/dashboard', '/outlets', '/users', '/job-types', '/jobs',
    '/checklists', '/service-requests', '/reports', '/settings',
    '/tracking', '/schedules', '/external-techs', '/audit-logs',
    '/vendors', '/amc', '/admin', '/hr'
  ],
  hr: [
    '/dashboard', '/hr'
  ],
  sub_admin: [
    '/dashboard', '/outlets', '/users', '/job-types', '/jobs',
    '/checklists', '/service-requests', '/reports',
    '/tracking', '/schedules', '/external-techs',
    '/vendors', '/amc', '/admin/analytics', '/admin/expenses', '/hr'
  ],
  operations: [
    '/dashboard', '/jobs', '/service-requests', '/reports',
    '/tracking', '/schedules', '/external-techs',
    '/vendors', '/amc', '/admin/analytics'
  ],
  outlet: [
    '/dashboard', '/my-vendors', '/my-technicians', '/jobs', '/external-techs', '/tracking', '/amc'
  ],
  vendor: [
    '/vendor/dashboard', '/vendor/jobs', '/vendor/technicians', '/vendor/invoices', '/vendor/amc'
  ],
  external_technician: [
    '/external-tech/dashboard', '/external-tech/jobs'
  ]
};

const publicPages = ['/login', '/forgot-password', '/setup-admin', '/onboard', '/no-access', '/vendor-portal', '/v'];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Allow static files, api routes, icons
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/mysterylogo') ||
    pathname.startsWith('/app_logo') ||
    pathname.startsWith('/uploads')
  ) {
    return NextResponse.next();
  }

  const isPublicPath = publicPages.some(
    page => pathname === page || pathname.startsWith(page) || routing.locales.some(locale => pathname === `/${locale}${page}` || pathname.startsWith(`/${locale}${page}`))
  );

  const user = req.auth?.user;

  // Not authenticated and not public → redirect to login
  if (!user && !isPublicPath) {
    req.nextUrl.pathname = '/login';
    return intlMiddleware(req);
  }

  const role = (user as { role?: string })?.role;

  // Internal technicians must use the mobile app
  if (user && role === 'internal_technician' && !pathname.includes('/no-access')) {
    req.nextUrl.pathname = '/no-access';
    return intlMiddleware(req);
  }

  // Check if the current route is allowed for this role
  if (user && !isPublicPath) {
    const allowedRoutes = role ? ROLE_ROUTES[role] : undefined;
    if (!allowedRoutes) {
      req.nextUrl.pathname = '/no-access';
      return intlMiddleware(req);
    }

    // Remove locale prefix for role checking
    const pathWithoutLocale = pathname.replace(new RegExp(`^/(${routing.locales.join('|')})`), '') || '/';
     
    if (pathWithoutLocale === '/') {
      if (role === 'vendor') req.nextUrl.pathname = '/vendor/dashboard';
      else if (role === 'external_technician') req.nextUrl.pathname = '/external-tech/dashboard';
      else req.nextUrl.pathname = '/dashboard';
      return intlMiddleware(req);
    }

    const isAllowed = allowedRoutes.some(route => pathWithoutLocale.startsWith(route));

    if (!isAllowed) {
      if (role === 'vendor') req.nextUrl.pathname = '/vendor/dashboard';
      else if (role === 'external_technician') req.nextUrl.pathname = '/external-tech/dashboard';
      else req.nextUrl.pathname = '/dashboard';
      return intlMiddleware(req);
    }
  }

  return intlMiddleware(req);
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

// trigger rebuild
