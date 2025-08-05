import { usePathname, useParams } from 'next/navigation';
import { FeatureIds, FeatureDisplayNames, FeatureRoutes } from '@/constants/features';

interface RouteInfo {
  title: string;
  loadingMessage: string;
  route: string;
  featureId?: FeatureIds;
}

export const useRouteInfo = (): RouteInfo => {
  const pathname = usePathname();
  const params = useParams();

  // Route detection logic - like a game's level progression system
  const getRouteInfo = (): RouteInfo => {
    // Level 1: Basic route detection
    const baseRoute = pathname.split('/')[1] || '';
    
    // Level 2: Advanced route detection with dynamic parameters
    const isDynamicRoute = Object.keys(params).length > 0;
    const dynamicId = params.id as string;
    
    // Level 3: Feature-based route mapping
    const featureRoutes = Object.entries(FeatureRoutes);
    const matchedFeature = featureRoutes.find(([_, route]) => {
      // Handle exact matches
      if (route === pathname) return true;
      
      // Handle dynamic routes (e.g., /dashboard/[id], /consolidation/[id])
      if (isDynamicRoute) {
        const basePath = pathname.split('/').slice(0, -1).join('/');
        return route === basePath;
      }
      
      return false;
    });

    // Level 4: Special case handling
    if (pathname === '/') {
      return {
        title: 'Home',
        loadingMessage: 'Loading your dashboard...',
        route: '/'
      };
    }

    if (pathname === '/dashboard/select') {
      return {
        title: 'Dashboard Selection',
        loadingMessage: 'Loading dashboard selection...',
        route: '/dashboard/select'
      };
    }

    if (pathname.startsWith('/dashboard/') && dynamicId) {
      return {
        title: 'Dashboard',
        loadingMessage: `Loading dashboard ${dynamicId}...`,
        route: '/dashboard'
      };
    }

    if (pathname.startsWith('/consolidation/') && dynamicId) {
      return {
        title: 'Consolidation',
        loadingMessage: `Loading consolidation ${dynamicId}...`,
        route: '/consolidation'
      };
    }

    // Level 5: Feature-based fallback
    if (matchedFeature) {
      const [featureId] = matchedFeature;
      const displayName = FeatureDisplayNames[featureId as FeatureIds];
      
      return {
        title: displayName,
        loadingMessage: `Loading ${displayName.toLowerCase()}...`,
        route: pathname,
        featureId: featureId as FeatureIds
      };
    }

    // Level 6: Generic fallback
    const routeName = baseRoute.charAt(0).toUpperCase() + baseRoute.slice(1);
    return {
      title: routeName || 'Loading',
      loadingMessage: `Loading ${routeName.toLowerCase()}...`,
      route: pathname
    };
  };

  return getRouteInfo();
}; 