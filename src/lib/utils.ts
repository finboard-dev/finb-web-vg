import { clsx as clsxn, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { store } from "./store/store";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsxn(inputs))
}


export function clsx(...classes: (string | boolean | ClassValue[] | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export function isMultiEntity(companyId: string) {
  const companies = store.getState().user.companies;
  const company = companies.find((company) => company.id === companyId);
  return company?.isMultiEntity || false;
}

export function isSelectedCompanyMultiEntity() {
  const companies = store.getState().user.companies;
  const selectedCompanyId = store.getState().user.selectedCompany?.id;
  const company = companies.find((company) => company.id === selectedCompanyId);
  console.log('company-select', company);
  return company?.isMultiEntity || false;
}