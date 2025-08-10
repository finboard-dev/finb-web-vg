'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { isPublicRoute, AUTH_CONFIG } from '../auth/authConfig';

// Routes that require a selected company
const ROUTES_REQUIRING_COMPANY = ['/', '/reports', '/consolidation', '/chat', '/dashboard', '/components', '/reconciliation'];

// Routes that require a selected organization
const ROUTES_REQUIRING_ORGANIZATION = [
  '/',
  '/reports',
  '/consolidation',
  '/chat',
  '/dashboard',
  '/components',
  '/company-selection',
  '/reconciliation',
];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const userState = useSelector((state: RootState) => state.user);

  const token = userState?.token;
  const selectedCompany = userState?.selectedCompany;
  const selectedOrganization = userState?.selectedOrganization;
  const isAuthenticated = !!token?.accessToken;
  const currentPathRequiresAuth = pathname && !isPublicRoute(pathname);

  useEffect(() => {
    // First check if user is authenticated
    if (!isAuthenticated && currentPathRequiresAuth) {
      console.log(`AuthGuard: User not authenticated, redirecting from ${pathname} to login`);

      sessionStorage.setItem(AUTH_CONFIG.redirectAfterLoginKey, pathname || '');

      router.push(AUTH_CONFIG.loginPath);
      return;
    }

    // If user is authenticated, check if they need to select an organization
    if (isAuthenticated) {
      console.log(`AuthGuard: User is authenticated on path ${pathname}`);

      // Check if current path requires an organization
      const requiresOrganization = ROUTES_REQUIRING_ORGANIZATION.some(
        (route) => pathname === route || pathname.startsWith(route + '/')
      );

      // If user is authenticated, has no selected organization, and is on a route that requires one
      if (!selectedOrganization && requiresOrganization) {
        console.log(
          `AuthGuard: User authenticated but no organization selected, redirecting from ${pathname} to organization-selection`
        );
        router.replace('/organization-selection');
        return;
      }

      // Check if current path requires a company
      const requiresCompany = ROUTES_REQUIRING_COMPANY.some(
        (route) => pathname === route || pathname.startsWith(route + '/')
      );

      // If user is authenticated, has no selected company, and is on a route that requires one
      if (!selectedCompany && requiresCompany) {
        console.log(
          `AuthGuard: User authenticated but no company selected, redirecting from ${pathname} to company-selection`
        );
        router.replace('/company-selection');
        return;
      }
    }
  }, [pathname, isAuthenticated, selectedOrganization, selectedCompany, router]);

  if (!isAuthenticated && currentPathRequiresAuth) {
    return null;
  }

  return <>{children}</>;
}

export default AuthGuard;
