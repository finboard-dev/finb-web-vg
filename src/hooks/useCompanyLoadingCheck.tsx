import { useSelector } from 'react-redux';
import { useCompanyData } from '@/hooks/query-hooks/useCompany';
import RouteAwareLoading from '@/components/ui/common/RouteAwareLoading';

export const useCompanyLoadingCheck = () => {
  const selectedCompanyId = useSelector((state: any) => state.user.selectedCompany?.id);
  const isStateCompaniesArrayEmpty = useSelector((state: any) => state.user.companies.length === 0);

  // Fetch company data
  const { isLoading: isCompanyDataLoading } = useCompanyData(selectedCompanyId);

  const shouldShowLoading = isCompanyDataLoading && isStateCompaniesArrayEmpty;

  const LoadingComponent = () => {
    if (shouldShowLoading) {
      return <RouteAwareLoading />;
    }
    return null;
  };

  return {
    isCompanyDataLoading,
    isStateCompaniesArrayEmpty,
    shouldShowLoading,
    LoadingComponent,
  };
};
