import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { 
  selectHasConsolidationFeature,
  selectHasReportingFeature,
  selectHasDashboardFeature,
  selectHasChatFeature,
  selectHasComponentsFeature,
  selectHasReconciliationFeature,
  selectHasAllFeatures,
} from '@/lib/store/slices/userSlice'
import { FeatureIds } from '@/constants/features'

export function useFeatureFlagsSync() {
  // Get feature flags from Redux
  const hasConsolidationFeature = useSelector(selectHasConsolidationFeature)
  const hasReportingFeature = useSelector(selectHasReportingFeature)
  const hasDashboardFeature = useSelector(selectHasDashboardFeature)
  const hasChatFeature = useSelector(selectHasChatFeature)
  const hasComponentsFeature = useSelector(selectHasComponentsFeature)
  const hasReconciliationFeature = useSelector(selectHasReconciliationFeature)
  const hasAllFeatures = useSelector(selectHasAllFeatures)

  useEffect(() => {
    // Build enabled features array
    const enabledFeatures: string[] = []
    
    if (hasConsolidationFeature || hasAllFeatures) enabledFeatures.push(FeatureIds.CONSOLIDATION)
    if (hasReportingFeature || hasAllFeatures) enabledFeatures.push(FeatureIds.REPORTING)
    if (hasDashboardFeature || hasAllFeatures) enabledFeatures.push(FeatureIds.DASHBOARD)
    if (hasChatFeature || hasAllFeatures) enabledFeatures.push(FeatureIds.FINB_AGENT)
    if (hasComponentsFeature || hasAllFeatures) enabledFeatures.push(FeatureIds.COMPONENTS)
    if (hasReconciliationFeature || hasAllFeatures) enabledFeatures.push(FeatureIds.RECONCILIATION)

    // Set feature flags in cookie for middleware access
    const featureFlagsData = {
      enabledFeatures,
      timestamp: Date.now()
    }

    // Set cookie (accessible by middleware)
    document.cookie = `feature-flags=${JSON.stringify(featureFlagsData)}; path=/; max-age=3600; SameSite=Strict`

    // Also set in sessionStorage for client-side access
    sessionStorage.setItem('feature-flags', JSON.stringify(featureFlagsData))
  }, [
    hasConsolidationFeature,
    hasReportingFeature,
    hasDashboardFeature,
    hasChatFeature,
    hasComponentsFeature,
    hasReconciliationFeature,
    hasAllFeatures
  ])
} 