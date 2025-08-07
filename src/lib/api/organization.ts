import { apiClient } from '../axios/config';

export interface UpdateOrganizationRequest {
  organizationId: string;
  updates: Record<string, any>;
}

export interface Organization {
  id: string;
  name: string;
  legalName?: string;
  status: string;
  enabledFeatures?: string[];
  billingEmail?: string;
  contactEmail?: string;
}

export const updateOrganization = async (data: UpdateOrganizationRequest): Promise<Organization> => {
  const response = await apiClient.post('/organization/update', data);
  return response.data;
}; 