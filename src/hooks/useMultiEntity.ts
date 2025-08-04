import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store/store';

/**
 * Custom hook to get the current multi-entity status of the selected company
 * @returns {boolean} True if the selected company is multi-entity, false otherwise
 */
export const useMultiEntity = (): boolean => {
  const companies = useSelector((state: RootState) => state.user.companies);
  const selectedCompany = useSelector((state: RootState) => state.user.selectedCompany);
  
  const company = companies.find((company) => company.id === selectedCompany?.id);
  return company?.isMultiEntity || false;
};

/**
 * Custom hook to get the consolidation label based on multi-entity status
 * @returns {string} 'Consolidation' for multi-entity companies, 'Mapping' for single-entity companies
 */
export const useConsolidationLabel = (): string => {
  const isMultiEntity = useMultiEntity();
  return isMultiEntity ? 'Consolidation' : 'Mapping';
}; 