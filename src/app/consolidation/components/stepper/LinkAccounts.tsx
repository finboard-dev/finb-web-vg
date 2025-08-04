'use client';
import React, { useState, useEffect, useMemo, useCallback, useRef, forwardRef, useImperativeHandle } from 'react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { REPORT_TYPES, REPORT_TYPE_COLUMNS } from '../../types/consolidationUiMapping';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { ChevronUp, ChevronDown, SearchIcon, ListFilter } from 'lucide-react';
import {
  useChartOfAccounts,
  useMappingForAccountByType,
  useSaveMappings,
} from '@/hooks/query-hooks/useConsolidationApi';
import { store } from '@/lib/store/store';
import { useAutoSave } from '@/hooks/useAutoSave';

// Types for Chart of Accounts API
export type ChartOfAccountNode = {
  mapped_account: any[];
  account_id: string;
  children: ChartOfAccountNode[];
  title: string;
};

export type ChartOfAccountsResponse = {
  code: string;
  message: string;
  data: {
    [companyId: string]: {
      [reportType: string]: {
        [accountType: string]: ChartOfAccountNode;
      };
    };
  };
};

interface LinkAccountsProps {
  onNext: () => void;
  selectedCompanyId: string;
}

// Helper to render account path with correct styles
function renderAccountPath(path: string) {
  const segments = path.split(' > ');
  return (
    <span>
      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        return (
          <span key={idx}>
            {!isLast && <span className="text-muted-foreground">{seg}</span>}
            {isLast && <span className="text-primary font-medium">{seg}</span>}
            {idx < segments.length - 1 && <span className="text-muted-foreground"> {'>'} </span>}
          </span>
        );
      })}
    </span>
  );
}

// Helper to get the type key from the label
function getTypeKeyFromLabel(label: string): string | undefined {
  const allTypes = Object.values(REPORT_TYPE_COLUMNS).flat();
  const found = allTypes.find((t) => t.label === label);
  return found?.key;
}

// Utility: Recursively find an account node by account_id in a tree
function findAccountRecursive(nodes: any[], accountId: string): any | null {
  for (const node of nodes) {
    if (node.account_id === accountId) return node;
    if (node.children && node.children.length > 0) {
      const found = findAccountRecursive(node.children, accountId);
      if (found) return found;
    }
  }
  return null;
}

// Utility: Find the mapped-to account for a given accountId in the mapping tree
function findMappedToAccountId(mappingTree: any, accountId: string, companyId: string): string | null {
  for (const typeKey of Object.keys(mappingTree)) {
    const stack = [...mappingTree[typeKey]];
    while (stack.length) {
      const node = stack.pop();
      if (node.mapped_account && node.mapped_account.length > 0) {
        for (const mapped of node.mapped_account) {
          if (mapped.account_id === accountId && mapped.realm_id === companyId) {
            return node.account_id;
          }
        }
      }
      if (node.children && node.children.length > 0) {
        stack.push(...node.children);
      }
    }
  }
  return null;
}

// Utility: Find mapped account info (including realm_id) for a given accountId
function findMappedAccountInfo(
  mappingTree: any,
  accountId: string,
  companyId: string
): {
  account_id: string;
  realm_id: string;
  title: string;
  is_eliminated: boolean;
} | null {
  for (const typeKey of Object.keys(mappingTree)) {
    const stack = [...mappingTree[typeKey]];
    while (stack.length) {
      const node = stack.pop();
      if (node.mapped_account && node.mapped_account.length > 0) {
        for (const mapped of node.mapped_account) {
          if (mapped.account_id === accountId && mapped.realm_id === companyId) {
            return mapped;
          }
        }
      }
      if (node.children && node.children.length > 0) {
        stack.push(...node.children);
      }
    }
  }
  return null;
}

// Helper to find elimination state for a specific account ID and company
function findEliminationState(mapping: any, accountId: string, companyId?: string, reportType?: string): boolean {
  const searchInNodes = (nodes: any[]): boolean | null => {
    for (const node of nodes) {
      const mappedAccount = node.mapped_account?.find((acc: any) => {
        if (companyId) {
          return acc.account_id === accountId && acc.realm_id === companyId;
        }
        return acc.account_id === accountId;
      });
      if (mappedAccount) {
        return mappedAccount.is_eliminated || false;
      }

      if (node.children && node.children.length > 0) {
        const found = searchInNodes(node.children);
        if (found !== null) return found;
      }
    }
    return null;
  };

  // Only search in the current report type's account types
  const currentReportTypeOptions = REPORT_TYPE_COLUMNS[reportType || 'ProfitAndLoss'] || [];
  for (const typeOpt of currentReportTypeOptions) {
    const nodes = mapping[typeOpt.key] || [];
    const found = searchInNodes(nodes);
    if (found !== null) return found;
  }
  return false;
}

// Helper to flatten accounts tree
function flattenAccounts(
  node: ChartOfAccountNode,
  parentPath: string[] = []
): { id: string; name: string; uniqueId: string }[] {
  const currentPath = [...parentPath, node.title];
  const fullPath = currentPath.join(' > ');
  let rows = [
    {
      id: node.account_id,
      name: fullPath,
      uniqueId: `${node.account_id}-${fullPath.replace(/[^a-zA-Z0-9]/g, '-')}`,
    },
  ];
  for (const child of node.children) {
    rows = rows.concat(flattenAccounts(child, currentPath));
  }
  return rows;
}

// Helper to flatten mapping tree
function flattenMappingTree(nodes: any[], parentPath: string[] = []): { id: string; name: string }[] {
  let rows: { id: string; name: string }[] = [];
  for (const node of nodes) {
    const currentPath = [...parentPath, node.title];
    rows.push({
      id: node.account_id,
      name: currentPath.join(' > '),
    });
    if (node.children && node.children.length > 0) {
      rows = rows.concat(flattenMappingTree(node.children, currentPath));
    }
  }
  return rows;
}

// Helper to get the last child name from a nested path
function getLastChildName(path: string): string {
  if (!path || typeof path !== 'string') return '';
  const segments = path.split(' > ');
  return segments[segments.length - 1] || path;
}

export const LinkAccounts = forwardRef(function LinkAccounts({ onNext, selectedCompanyId }: LinkAccountsProps, ref) {
  const [reportType, setReportType] = useState(REPORT_TYPES[0].value);
  const [mappedSelections, setMappedSelections] = useState<{
    [rowId: string]: string;
  }>({});
  const [eliminationStates, setEliminationStates] = useState<{
    [rowId: string]: boolean;
  }>({});
  const [showOnlyUnmapped, setShowOnlyUnmapped] = useState(false);
  const [typeFilterOpen, setTypeFilterOpen] = useState(false);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [companyFilterOpen, setCompanyFilterOpen] = useState(false);
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('all');
  const [nameFilterValue, setNameFilterValue] = useState<string>('');
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [hasUserChanges, setHasUserChanges] = useState(false);
  const [initialPayload, setInitialPayload] = useState<any>(null);
  const hasStoredInitialPayload = useRef(false);
  const typeFilterRef = useRef<HTMLDivElement>(null);
  const companyFilterRef = useRef<HTMLDivElement>(null);

  // Auto-save hook
  const autoSave = useAutoSave({
    debounceMs: 2000,
    onSave: async (payload) => {
      return saveMapping.mutateAsync(payload);
    },
    onError: (error) => {
      console.error('Auto-save failed:', error);
    },
    onSuccess: () => {
      console.log('Auto-save successful');
    },
  });

  const companiesData = store?.getState()?.user?.companies;
  const { data: accountsData, isLoading: accountsLoading } = useChartOfAccounts(selectedCompanyId);
  const { data: mappingData, isLoading: mappingLoading } = useMappingForAccountByType(selectedCompanyId, reportType);
  const saveMapping = useSaveMappings();

  // Prevent auto-save during initial loading
  useEffect(() => {
    if (accountsLoading || mappingLoading) {
      // Clear any pending auto-save during loading
      autoSave.triggerAutoSave(null);
    }
  }, [accountsLoading, mappingLoading]);

  const selectedCompanyIdToUse = store?.getState()?.user?.selectedCompany?.id;
  const selectedCompanyInfo = companiesData?.find((c: any) => c.id === selectedCompanyIdToUse);

  // Memoized function to process accounts for a company
  const processCompanyAccounts = useCallback(
    (companyId: string, companyName: string) => {
      if (!accountsData?.data?.[companyId]?.[reportType]) return [];

      const companyData = accountsData.data[companyId];
      const typeOptions = REPORT_TYPE_COLUMNS[reportType] || [];
      const allRows: any[] = [];

      for (const typeOpt of typeOptions) {
        const rootNode = companyData[reportType][typeOpt.key];
        if (!rootNode) continue;

        const flatRows = flattenAccounts(rootNode);
        const processedRows = flatRows
          .filter((row) => row.name !== rootNode.title)
          .map((row, index) => {
            let namePath = row.name;
            if (namePath.startsWith(rootNode.title + ' > ')) {
              namePath = namePath.slice((rootNode.title + ' > ').length);
            }

            // Use uniqueId instead of row.id to prevent duplicate keys
            const rowId = `${row.uniqueId}-${typeOpt.key}-${companyId}`;

            const eliminate =
              eliminationStates[rowId] !== undefined
                ? eliminationStates[rowId]
                : mappingData?.data?.mapping
                ? findEliminationState(mappingData.data.mapping, row.id, companyId, reportType)
                : false;

            return {
              id: rowId,
              originalAccountId: row.id, // Keep original account_id for API calls
              name: renderAccountPath(namePath),
              originalName: namePath, // Store the original string name for filtering
              type: typeOpt.label,
              company: companyName,
              companyId: companyId,
              mappedTo: <span className="text-muted-foreground">Unmapped</span>,
              eliminate: eliminate,
              checked: false,
            };
          });

        allRows.push(...processedRows);
      }

      return allRows;
    },
    [accountsData, reportType, mappingData, selectedCompanyId]
  );

  // Memoized rows computation
  const rows = useMemo(() => {
    if (!accountsData?.data) return [];

    const allRows: any[] = [];
    Object.keys(accountsData.data).forEach((companyId) => {
      const company = companiesData?.find((c: any) => c.id === companyId);
      const companyName = company?.name || 'Unknown Company';
      allRows.push(...processCompanyAccounts(companyId, companyName));
    });
    return allRows;
  }, [accountsData, selectedCompanyId, companiesData, processCompanyAccounts, eliminationStates]);

  // Create payload for save mappings
  const createSavePayload = useCallback(() => {
    const payload: any = {
      realm_id: selectedCompanyId,
      report_type: reportType,
      mapping: mappingData?.data?.mapping ? JSON.parse(JSON.stringify(mappingData.data.mapping)) : {},
    };

    // Remove unmapped accounts
    const allAccountIds = rows.map((row) => (row as any).originalAccountId || row.id.split('-')[0]);
    const mappedAccountIds = Object.keys(mappedSelections).map((rowId) => {
      const row = rows.find((r) => r.id === rowId);
      return (row as any)?.originalAccountId || rowId.split('-')[0];
    });
    const unmappedAccountIds = allAccountIds.filter((accountId) => !mappedAccountIds.includes(accountId));

    const removeAccountFromAllNodes = (nodes: any[], accountId: string) => {
      for (const node of nodes) {
        if (node.mapped_account) {
          node.mapped_account = node.mapped_account.filter((acc: any) => acc.account_id !== accountId);
        }
        if (node.children && node.children.length > 0) {
          removeAccountFromAllNodes(node.children, accountId);
        }
      }
    };

    const typeOptions = REPORT_TYPE_COLUMNS[reportType] || [];
    for (const typeOpt of typeOptions) {
      if (payload.mapping[typeOpt.key]) {
        for (const accountId of unmappedAccountIds) {
          removeAccountFromAllNodes(payload.mapping[typeOpt.key], accountId);
        }
      }
    }

    // Add/update mappings
    for (const [rowId, mappedId] of Object.entries(mappedSelections)) {
      const row = rows.find((r) => r.id === rowId);
      if (!row) continue;

      const typeKey = getTypeKeyFromLabel(row.type);
      if (!typeKey || !payload.mapping[typeKey]) continue;

      const targetNode = findAccountRecursive(payload.mapping[typeKey], mappedId);
      if (!targetNode) continue;

      const companyId = (row as any).companyId || selectedCompanyId;
      const sourceAccount = findAccountRecursive(
        accountsData?.data?.[companyId]?.[reportType]?.[typeKey]
          ? [accountsData.data[companyId][reportType][typeKey]]
          : [],
        (row as any).originalAccountId || rowId.split('-')[0]
      );
      if (!sourceAccount) continue;

      const mappedAccountObject = {
        account_id: sourceAccount.account_id,
        realm_id: companyId,
        title: sourceAccount.title,
        is_eliminated: eliminationStates[rowId] !== undefined ? eliminationStates[rowId] : row.eliminate || false,
      };

      // First, remove this account from ALL nodes in this type to ensure it's not duplicated
      const removeAccountFromAllNodesInType = (nodes: any[], accountId: string) => {
        for (const node of nodes) {
          if (node.mapped_account) {
            node.mapped_account = node.mapped_account.filter((acc: any) => acc.account_id !== accountId);
          }
          if (node.children && node.children.length > 0) {
            removeAccountFromAllNodesInType(node.children, accountId);
          }
        }
      };

      // Remove the account from all nodes in this type first
      removeAccountFromAllNodesInType(payload.mapping[typeKey], sourceAccount.account_id);

      // Now add it to the target node
      targetNode.mapped_account.push(mappedAccountObject);
    }

    return payload;
  }, [selectedCompanyId, reportType, mappingData, rows, mappedSelections, accountsData, eliminationStates]);

  // Apply mappings from API data
  useEffect(() => {
    if (!mappingData?.data?.mapping || rows.length === 0) return;

    const currentMappedSelections = { ...mappedSelections };
    let hasChanges = false;

    rows.forEach((row) => {
      const accountId = (row as any).originalAccountId || row.id.split('-')[0];
      const rowCompanyId = (row as any).companyId || selectedCompanyId;

      const mappedToId = findMappedToAccountId(mappingData.data.mapping, accountId, rowCompanyId);
      if (mappedToId) {
        const mappedAccountInfo = findMappedAccountInfo(mappingData.data.mapping, accountId, rowCompanyId);

        if (mappedAccountInfo && mappedAccountInfo.realm_id === rowCompanyId) {
          if (!currentMappedSelections[row.id]) {
            currentMappedSelections[row.id] = mappedToId;
            hasChanges = true;
          }
        }
      }
    });

    if (hasChanges) {
      setMappedSelections(currentMappedSelections);
      // Reset user changes flag when new data loads
      setHasUserChanges(false);
    }
  }, [mappingData, rows, selectedCompanyId, mappedSelections]);

  // Store initial payload when data first loads (only once)
  useEffect(() => {
    if (mappingData?.data?.mapping && !hasStoredInitialPayload.current) {
      const initialPayloadData = createSavePayload();
      setInitialPayload(initialPayloadData);
      hasStoredInitialPayload.current = true;
    }
  }, [mappingData, createSavePayload]);

  // Trigger auto-save when mappedSelections or eliminationStates change (only if payload differs from initial)
  useEffect(() => {
    // Only trigger auto-save if data is loaded and payload differs from initial
    if (
      (Object.keys(mappedSelections).length > 0 || Object.keys(eliminationStates).length > 0) &&
      !accountsLoading &&
      !mappingLoading &&
      mappingData?.data?.mapping &&
      initialPayload
    ) {
      const currentPayload = createSavePayload();
      if (currentPayload && Object.keys(currentPayload.mapping).length > 0) {
        // Compare current payload with initial payload
        const hasPayloadChanged = JSON.stringify(currentPayload) !== JSON.stringify(initialPayload);

        if (hasPayloadChanged) {
          autoSave.triggerAutoSave(currentPayload);
        }
      }
    }
  }, [mappedSelections, eliminationStates, createSavePayload, accountsLoading, mappingLoading, mappingData, initialPayload]);

  // Close type filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (typeFilterRef.current && !typeFilterRef.current.contains(event.target as Node)) {
        setTypeFilterOpen(false);
      }
      if (companyFilterRef.current && !companyFilterRef.current.contains(event.target as Node)) {
        setCompanyFilterOpen(false);
      }
    };

    if (typeFilterOpen || companyFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [typeFilterOpen, companyFilterOpen]);

  // Handlers
  const handleEliminateChange = useCallback(
    (id: string, value: boolean) => {
      // If there are selected rows and the changed row is among them, apply to all selected
      if (selectedRows.size > 0 && selectedRows.has(id)) {
        setEliminationStates((prev) => {
          const newState = { ...prev };
          selectedRows.forEach((selectedRowId) => {
            newState[selectedRowId] = value;
          });
          return newState;
        });
      } else {
        // Single row elimination (original behavior)
        setEliminationStates((prev) => {
          const newState = { ...prev, [id]: value };
          return newState;
        });
      }

      // Mark that user has made changes
      setHasUserChanges(true);

      // Trigger auto-save after elimination state change
      setTimeout(() => {
        if (!accountsLoading && !mappingLoading && mappingData?.data?.mapping && initialPayload) {
          const currentPayload = createSavePayload();
          if (currentPayload && Object.keys(currentPayload.mapping).length > 0) {
            // Compare current payload with initial payload
            const hasPayloadChanged = JSON.stringify(currentPayload) !== JSON.stringify(initialPayload);

            if (hasPayloadChanged) {
              autoSave.triggerAutoSave(currentPayload);
            }
          }
        }
      }, 100);
    },
    [selectedRows, createSavePayload]
  );

  const handleCheckboxChange = useCallback(
    (id: string, value: boolean) => {
      setSelectedRows((prev) => {
        const newSet = new Set(prev);
        if (value) {
          newSet.add(id);
        } else {
          newSet.delete(id);
        }
        return newSet;
      });

      // Connect checkbox selection to type filter
      if (value) {
        // When checking a row, set the type filter to that row's type
        const row = rows.find((r) => r.id === id);
        if (row) {
          setSelectedTypeFilter(row.type);
        }
      } else {
        // When unchecking a row, check if we should clear the type filter
        const row = rows.find((r) => r.id === id);
        if (row && selectedTypeFilter === row.type) {
          // Check if there are any other selected rows of this type
          const remainingSelectedOfType = Array.from(selectedRows).some((selectedId) => {
            const selectedRow = rows.find((r) => r.id === selectedId);
            return selectedRow && selectedRow.type === row.type;
          });

          if (!remainingSelectedOfType) {
            // No more selected rows of this type, clear the filter
            setSelectedTypeFilter('all');
          }
        }
      }
    },
    [rows, selectedTypeFilter, selectedRows]
  );

  const handleMappedToChange = useCallback(
    (rowId: string, mappedId: string) => {
      const currentMapping = mappedSelections[rowId];

      // If there are selected rows and the changed row is among them, apply to all selected
      if (selectedRows.size > 0 && selectedRows.has(rowId)) {
        setMappedSelections((prev) => {
          const newSelections = { ...prev };

          selectedRows.forEach((selectedRowId) => {
            if (mappedId === 'unmapped') {
              delete newSelections[selectedRowId];
            } else {
              newSelections[selectedRowId] = mappedId;
            }
          });

          return newSelections;
        });

        // Reset elimination states for all selected rows
        setEliminationStates((prev) => {
          const newStates = { ...prev };
          selectedRows.forEach((selectedRowId) => {
            if (mappedId === 'unmapped') {
              delete newStates[selectedRowId];
              // Also explicitly set eliminate to false for this row
              newStates[selectedRowId] = false;
            }
          });
          return newStates;
        });
      } else {
        // Single row mapping (original behavior)
        if (mappedId === 'unmapped') {
          setMappedSelections((prev) => {
            const newSelections = { ...prev };
            delete newSelections[rowId];
            return newSelections;
          });
          // Reset elimination state when unmapping
          setEliminationStates((prev) => {
            const newStates = { ...prev };
            delete newStates[rowId];
            // Also explicitly set eliminate to false for this row
            newStates[rowId] = false;
            return newStates;
          });
        } else {
          // Remove this account from any previous mapping first
          setMappedSelections((prev) => {
            const newSelections = { ...prev };

            // Remove this account from its previous mapping (if any)
            if (currentMapping && currentMapping !== 'unmapped') {
              // The account is already being removed from the previous mapping
              // when we update the mapping data structure
            }

            // Set the new mapping
            newSelections[rowId] = mappedId;
            return newSelections;
          });
        }
      }

      // Mark that user has made changes
      setHasUserChanges(true);

      // Trigger auto-save after mapping change
      setTimeout(() => {
        if (!accountsLoading && !mappingLoading && mappingData?.data?.mapping && initialPayload) {
          const currentPayload = createSavePayload();
          if (currentPayload && Object.keys(currentPayload.mapping).length > 0) {
            // Compare current payload with initial payload
            const hasPayloadChanged = JSON.stringify(currentPayload) !== JSON.stringify(initialPayload);

            if (hasPayloadChanged) {
              autoSave.triggerAutoSave(currentPayload);
            }
          }
        }
      }, 100);
    },
    [mappedSelections, selectedRows, createSavePayload]
  );

  // Handlers without silent save
  const handleReportTypeChange = useCallback(
    (newReportType: string) => {
      setReportType(newReportType);
      // Reset initial payload tracking for new report type
      setInitialPayload(null);
      hasStoredInitialPayload.current = false;

      // Trigger manual save when report type changes (only if payload differs from initial)
      if (!accountsLoading && !mappingLoading && mappingData?.data?.mapping && initialPayload) {
        const currentPayload = createSavePayload();
        if (currentPayload && Object.keys(currentPayload.mapping).length > 0) {
          // Compare current payload with initial payload
          const hasPayloadChanged = JSON.stringify(currentPayload) !== JSON.stringify(initialPayload);

          if (hasPayloadChanged) {
            autoSave.manualSave(currentPayload);
          }
        }
      }
    },
    [createSavePayload, accountsLoading, mappingLoading, mappingData, initialPayload]
  );

  // Filtered rows
  const filteredRows = useMemo(() => {
    console.log('Filtering rows with selectedTypeFilter:', selectedTypeFilter);
    return rows.filter((row) => {
      if (showOnlyUnmapped && mappedSelections[row.id]) return false;

      if (selectedCompanyFilter !== 'all') {
        const rowCompanyId = (row as any).companyId;
        if (rowCompanyId !== selectedCompanyFilter) return false;
      }

      if (nameFilterValue) {
        // For nested names, search in the last child name
        const originalName = (row as any).originalName || '';
        const lastChildName = getLastChildName(originalName);
        if (!lastChildName.toLowerCase().includes(nameFilterValue.toLowerCase())) {
          return false;
        }
      }

      // Type filtering - prioritize manual type filter over focused type
      if (selectedTypeFilter !== 'all') {
        console.log(
          'Filtering by type:',
          selectedTypeFilter,
          'Row type:',
          row.type,
          'Match:',
          row.type === selectedTypeFilter
        );
        if (row.type !== selectedTypeFilter) {
          return false;
        }
      }

      return true;
    });
  }, [rows, showOnlyUnmapped, mappedSelections, selectedTypeFilter, selectedCompanyFilter, nameFilterValue]);

  // Get accounts of the currently selected type for select all functionality
  const getAccountsOfSelectedType = useCallback(() => {
    if (selectedRows.size === 0) {
      // If no accounts are selected, allow selecting all accounts
      return filteredRows.map((row) => row.id);
    }

    // If focused on a type, only select accounts of that type
    if (selectedTypeFilter) {
      return filteredRows.filter((row) => row.type === selectedTypeFilter).map((row) => row.id);
    }

    // Get the type of currently selected accounts
    const selectedAccountTypes = new Set();
    selectedRows.forEach((rowId) => {
      const row = filteredRows.find((r) => r.id === rowId);
      if (row) {
        selectedAccountTypes.add(row.type);
      }
    });

    // If multiple types are selected, return only the first type's accounts
    const firstSelectedType = Array.from(selectedAccountTypes)[0] as string;
    return filteredRows.filter((row) => row.type === firstSelectedType).map((row) => row.id);
  }, [filteredRows, selectedRows, selectedTypeFilter]);

  // Helper function to get company name from company ID
  const getCompanyName = useCallback(
    (companyId: string) => {
      const company = companiesData?.find((c: any) => c.id === companyId);
      return company?.name || companyId;
    },
    [companiesData]
  );

  // Unique companies for dropdown
  const uniqueCompanies = useMemo(() => {
    const companies = new Map();
    rows.forEach((row) => {
      const companyId = (row as any).companyId;
      const companyName = row.company;
      if (companyId && companyName) {
        companies.set(companyId, companyName);
      }
    });
    return Array.from(companies.entries());
  }, [rows]);

  // Check if we should show company filter (only if multiple companies exist from API data)
  const shouldShowCompanyFilter = uniqueCompanies.length > 1;

  // Unique types for dropdown
  const uniqueTypes = useMemo(() => {
    const types = new Set<string>();
    rows.forEach((row) => {
      if (row.type) {
        types.add(row.type);
      }
    });
    return Array.from(types).sort();
  }, [rows]);

  useImperativeHandle(ref, () => ({
    async handleSave() {
      const payload = createSavePayload();
      return saveMapping.mutateAsync(payload);
    },
    isAutoSaving: autoSave.isSaving,
  }));

  return (
    <>
      <div className="px-10 pt-8 bg-white shrink-0">
        <div className="flex-wrap bg-white border border-gray-200 rounded-2xl p-4 flex gap-8 items-end w-full minw-full mx-auto">
          {(() => {
            const filters = [
              {
                label: 'REPORT TYPE',
                value: reportType,
                onChange: handleReportTypeChange,
                options: REPORT_TYPES.map((rt) => ({
                  value: rt.value,
                  label: rt.label,
                })),
                placeholder: 'Select report type',
              },
            ];

            return filters.map((filter, index) => (
              <div key={index} className="flex flex-col min-w-56">
                <Label className="text-xs font-medium text-[#767A8B] mb-2 tracking-wide">{filter.label}</Label>
                <Select value={filter.value} onValueChange={filter.onChange}>
                  <SelectTrigger className="text-sm min-w-full bg-white">
                    <SelectValue placeholder={filter.placeholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {filter.options?.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ));
          })()}
        </div>
      </div>

      <div className="px-10 bg-white pt-4 pb-2">
        <div className="flex pb-4 pt-3 justify-between w-full items-center">
          <div className="flex items-center gap-3">
            <span className="text-sm text-blue-600 font-medium">{selectedRows.size} accounts selected</span>
            {(() => {
              const selectedAccountTypes = new Set();
              selectedRows.forEach((rowId) => {
                const row = filteredRows.find((r) => r.id === rowId);
                if (row) {
                  selectedAccountTypes.add(row.type);
                }
              });

              if (selectedAccountTypes.size > 1) {
                return (
                  <span className="text-sm text-orange-600 font-medium">
                    (Multiple types selected - only first type mapping options shown)
                  </span>
                );
              }
              return null;
            })()}
            {selectedRows.size > 0 && (
              <span className="text-sm text-gray-600 font-medium">
                (Change any "Mapped To" dropdown or "Eliminate" switch to apply to all selected)
              </span>
            )}
          </div>

          <div className="flex items-center text-sm mt-3 text-sec h-full font-medium gap-2">
            SHOW ONLY UNMAPPED
            <Switch
              className="data-[state=unchecked]:bg-[#e5e7eb] data-[state=checked]:bg-[#007aff] h-5 w-9"
              checked={showOnlyUnmapped}
              onCheckedChange={setShowOnlyUnmapped}
            />
          </div>
        </div>

        <div className="w-full border rounded-2xl bg-white overflow-hidden">
          {/* Fixed Header */}
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col className="w-12" />
              <col className="w-80" />
              <col className="w-32" />
              <col className="w-40" />
              <col className="w-48" />
              {shouldShowCompanyFilter && <col className="w-32" />}
            </colgroup>
            <thead className="">
              <tr className="bg-white h-14">
                {[
                  {
                    label: '',
                    className: 'px-4 py-3 border-b border-r border-[#EFF1F5]',
                    content: (
                      <Checkbox
                        checked={selectedRows.size > 0 && selectedRows.size === getAccountsOfSelectedType().length}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedRows(new Set(getAccountsOfSelectedType()));
                          } else {
                            setSelectedRows(new Set());
                            // Don't change the type filter when unchecking select all
                          }
                        }}
                        disabled={selectedTypeFilter === 'all'}
                        className="w-4 h-4 data-[state=checked]:bg-white data-[state=checked]:text-[#007aff] data-[state=checked]:border-[#007aff] disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    ),
                  },
                  {
                    label: 'Search by Name',
                    className:
                      'text-left px-4 py-3 border-b border-r border-[#EFF1F5] font-normal text-sec text-sm relative',
                    showSort: true,
                    icon: <SearchIcon className="w-4 h-4 text-sec" />,
                    content: (
                      <div className="flex items-center gap-2 w-full">
                        <Input
                          type="text"
                          placeholder="Search by name..."
                          value={nameFilterValue}
                          style={{
                            border: 'none !important',
                            boxShadow: 'none !important',
                            outline: 'none !important',
                            backgroundColor: 'transparent !important',
                          }}
                          onChange={(e) => setNameFilterValue(e.target.value)}
                          className="text-sm h-8 border-none focus:ring-0 focus:ring-offset-0 focus:outline-none focus:border-none p-0 flex-1"
                        />
                        <SearchIcon className="w-4 h-4 text-sec flex-shrink-0" />
                        {nameFilterValue && (
                          <button
                            onClick={() => setNameFilterValue('')}
                            className="text-gray-400 hover:text-gray-600 text-sm"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ),
                  },
                  {
                    label: 'Type',
                    className:
                      'text-left px-4 py-3 border-b border-r border-[#EFF1F5] font-normal text-sec text-sm relative cursor-pointer',
                    showSort: true,
                    icon: <ChevronDown className="w-4 h-4 text-sec" />,
                    content: (
                      <div
                        className={`flex items-center justify-between gap-2 w-full ${
                          selectedRows.size > 0 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                        }`}
                        onClick={() => {
                          console.log('Type dropdown clicked, selectedRows.size:', selectedRows.size);
                          if (selectedRows.size === 0) {
                            console.log('Opening type dropdown');
                            setTypeFilterOpen(!typeFilterOpen);
                          } else {
                            console.log('Type dropdown blocked - rows selected');
                          }
                        }}
                        ref={typeFilterRef}
                      >
                        <span
                          className={selectedTypeFilter !== 'all' ? 'text-blue-600 font-medium' : ''}
                          title={selectedTypeFilter !== 'all' ? selectedTypeFilter : 'Type'}
                        >
                          {selectedTypeFilter !== 'all'
                            ? selectedTypeFilter.length > 6
                              ? `${selectedTypeFilter.substring(0, 6)}...`
                              : selectedTypeFilter
                            : 'Type'}
                        </span>
                        <div className="flex items-center gap-1">
                          <ListFilter
                            className={`w-4 h-4 ${selectedTypeFilter !== 'all' ? 'text-blue-600' : 'text-sec'}`}
                          />
                          {/* {selectedRows.size > 0 && (
                            <span className="text-xs text-orange-600 ml-1">(Uncheck rows to change filter)</span>
                          )} */}
                        </div>
                        {typeFilterOpen && typeFilterRef.current && (
                          <div
                            className="fixed bg-white border border-gray-200 rounded-md shadow-lg z-[9999] min-w-48 py-1"
                            style={{
                              top: typeFilterRef.current.getBoundingClientRect().bottom + 4,
                              left:
                                typeFilterRef.current.getBoundingClientRect().left +
                                typeFilterRef.current.getBoundingClientRect().width / 2 -
                                96, // Center the dropdown (96px = min-w-48 / 2)
                            }}
                          >
                            <div
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                              onClick={() => {
                                console.log('All Types clicked');
                                setSelectedTypeFilter('all');
                                setTypeFilterOpen(false);
                              }}
                            >
                              All Types
                            </div>
                            {uniqueTypes.map((type) => (
                              <div
                                key={type}
                                className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                                onClick={() => {
                                  console.log('Type clicked:', type);
                                  console.log('Current selectedTypeFilter before:', selectedTypeFilter);
                                  setSelectedTypeFilter(type);
                                  console.log('Setting selectedTypeFilter to:', type);
                                  setTypeFilterOpen(false);
                                }}
                              >
                                {type}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    label: 'Company',
                    className:
                      'text-left px-4 py-3 border-b border-r border-[#EFF1F5] font-normal text-sec text-sm relative cursor-pointer',
                    showSort: true,
                    icon: <ChevronDown className="w-4 h-4 text-sec" />,
                    content: shouldShowCompanyFilter ? (
                      <div
                        className={`flex items-center justify-between gap-2 w-full ${
                          selectedRows.size > 0 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                        }`}
                        onClick={() => {
                          if (selectedRows.size === 0) {
                            setCompanyFilterOpen(!companyFilterOpen);
                          }
                        }}
                        ref={companyFilterRef}
                      >
                        <span
                          className={selectedCompanyFilter !== 'all' ? 'text-blue-600 font-medium' : ''}
                          title={selectedCompanyFilter !== 'all' ? getCompanyName(selectedCompanyFilter) : 'Company'}
                        >
                          {selectedCompanyFilter !== 'all'
                            ? getCompanyName(selectedCompanyFilter).length > 6
                              ? `${getCompanyName(selectedCompanyFilter).substring(0, 6)}...`
                              : getCompanyName(selectedCompanyFilter)
                            : 'Company'}
                        </span>
                        <div className="flex items-center gap-1">
                          <ListFilter
                            className={`w-4 h-4 ${selectedCompanyFilter !== 'all' ? 'text-blue-600' : 'text-sec'}`}
                          />
                        </div>
                        {companyFilterOpen && companyFilterRef.current && (
                          <div
                            className="fixed bg-white border border-gray-200 rounded-md shadow-lg z-[9999] min-w-48 py-1"
                            style={{
                              top: companyFilterRef.current.getBoundingClientRect().bottom + 4,
                              left:
                                companyFilterRef.current.getBoundingClientRect().left +
                                companyFilterRef.current.getBoundingClientRect().width / 2 -
                                96, // Center the dropdown (96px = min-w-48 / 2)
                            }}
                          >
                            <div
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                              onClick={() => {
                                setSelectedCompanyFilter('all');
                                setCompanyFilterOpen(false);
                              }}
                            >
                              All Companies
                            </div>
                            {uniqueCompanies.map(([companyId, companyName]) => (
                              <div
                                key={companyId}
                                className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                                onClick={() => {
                                  setSelectedCompanyFilter(companyId);
                                  setCompanyFilterOpen(false);
                                }}
                              >
                                {companyName}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span>Company</span>
                        <div className="flex flex-col">
                          <ChevronUp className="w-3 h-3 text-sec -mb-1" />
                          <ChevronDown className="w-3 h-3 text-sec" />
                        </div>
                      </div>
                    ),
                  },
                  {
                    label: 'Mapped To',
                    className: `text-left px-4 py-3 border-b border-[#EFF1F5] border-l ${
                      shouldShowCompanyFilter ? 'border-r' : ''
                    } font-normal text-sec text-sm`,
                    showSort: true,
                    icon: (
                      <div className="flex flex-col">
                        <ChevronUp className="w-3 h-3 text-sec -mb-1" />
                        <ChevronDown className="w-3 h-3 text-sec" />
                      </div>
                    ),
                  },
                  ...(shouldShowCompanyFilter
                    ? [
                        {
                          label: 'Eliminate',
                          className: 'text-center px-4 py-3 border-b border-[#EFF1F5] font-normal text-sec text-sm',
                          showSort: false,
                        },
                      ]
                    : []),
                ].map((column, index) => (
                  <th key={index} className={column.className}>
                    {column.content || (
                      <div
                        className={`flex items-center ${column.showSort ? 'justify-between' : 'justify-center'} gap-2`}
                      >
                        {column.label}
                        {column.icon && column.icon}
                        {/* {column.showSort && (
                          <div className="flex flex-col">
                            <ChevronUp className="w-3 h-3 text-sec -mb-1" />
                            <ChevronDown className="w-3 h-3 text-sec" />
                          </div>
                        )} */}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
          </table>

          {/* Scrollable Body */}
          <div style={{ maxHeight: 'calc(100vh - 400px)', overflowY: 'auto' }}>
            {accountsLoading || mappingLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#007aff] mx-auto mb-3"></div>
                  <p className="text-sm text-gray-500">Loading accounts...</p>
                </div>
              </div>
            ) : (
              <table className="w-full select-none border-collapse table-fixed">
                <colgroup>
                  <col className="w-12" />
                  <col className="w-80" />
                  <col className="w-32" />
                  <col className="w-40" />
                  <col className="w-48" />
                  {shouldShowCompanyFilter && <col className="w-32" />}
                </colgroup>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={shouldShowCompanyFilter ? 6 : 5} className="px-4 py-12 text-center">
                        <div className="text-center">
                          <p className="text-sm text-gray-500 mb-1">
                            {showOnlyUnmapped ? 'No unmapped accounts found' : 'No accounts found'}
                          </p>
                          <p className="text-xs text-gray-400">
                            {showOnlyUnmapped ? 'All accounts have been mapped' : 'Try adjusting your filters'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, index) => {
                      const isLastRow = index === filteredRows.length - 1;
                      const typeKey = getTypeKeyFromLabel(row.type);
                      const rowMappingOptions =
                        mappingData?.data?.mapping && typeKey
                          ? flattenMappingTree(mappingData.data.mapping[typeKey] || [])
                          : [];
                      const selectedValue = mappedSelections[row.id];
                      const selectedOption = rowMappingOptions.find((opt) => opt.id === selectedValue);
                      const displayText = selectedOption ? selectedOption.name : 'Unmapped';
                      const isMapped = !!selectedValue;

                      // Check if this account should be disabled for selection
                      // If any accounts are selected, disable accounts of different types
                      const selectedAccountTypes = new Set();
                      selectedRows.forEach((rowId) => {
                        const row = filteredRows.find((r) => r.id === rowId);
                        if (row) {
                          selectedAccountTypes.add(row.type);
                        }
                      });

                      const isDisabledForSelection =
                        selectedRows.size > 0 && selectedAccountTypes.size > 0 && !selectedAccountTypes.has(row.type);

                      const cells = [
                        {
                          content: (
                            <div className="flex justify-center">
                              <Checkbox
                                checked={selectedRows.has(row.id)}
                                onCheckedChange={(checked) => handleCheckboxChange(row.id, checked as boolean)}
                                disabled={isDisabledForSelection}
                                className="w-4 h-4 data-[state=checked]:bg-white data-[state=checked]:text-[#007aff] data-[state=checked]:border-[#007aff] disabled:opacity-50 disabled:cursor-not-allowed"
                              />
                            </div>
                          ),
                          className: 'px-4 py-4',
                        },
                        {
                          content: row.name,
                          className: 'px-4 py-4 text-sm border-l',
                        },
                        {
                          content: row.type,
                          className: 'px-4 py-4 text-sm text-sec font-light',
                        },
                        {
                          content: row.company,
                          className: 'px-4 py-4 text-sm text-sec font-light',
                        },
                        {
                          content: (
                            <div className="max-w-full overflow-hidden">
                              <Select
                                value={selectedValue || ''}
                                onValueChange={(val) => handleMappedToChange(row.id, val)}
                              >
                                <SelectTrigger className="text-sm bg-transparent focus:ring-0 focus:ring-offset-0 focus:outline-none border-none shadow-none p-0 h-auto w-full flex items-center [&>svg:not(.custom-chevron)]:hidden">
                                  <span
                                    className={`truncate block flex-1 text-left ${
                                      isMapped ? 'text-[#007AFF]' : 'text-sec'
                                    }`}
                                    title={displayText}
                                  >
                                    {displayText.length > 20 ? `${displayText.substring(0, 20)}...` : displayText}
                                  </span>
                                  <ChevronDown className="w-4 h-4 text-sec ml-2 flex-shrink-0 custom-chevron" />
                                </SelectTrigger>
                                <SelectContent
                                  style={{
                                    maxHeight: 300,
                                    overflowY: 'auto',
                                  }}
                                >
                                  <SelectItem key="unmapped" value="unmapped">
                                    <span className="text-sec">Unmapped</span>
                                  </SelectItem>
                                  {rowMappingOptions.map((opt) => (
                                    <SelectItem key={opt.id} value={opt.id}>
                                      {renderAccountPath(opt.name)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          ),
                          className: 'px-4 py-4 border-l border-r border-[#EFF1F5] text-sm',
                        },
                        ...(shouldShowCompanyFilter
                          ? [
                              {
                                content: (
                                  <Switch
                                    checked={
                                      eliminationStates[row.id] !== undefined
                                        ? eliminationStates[row.id]
                                        : row.eliminate
                                    }
                                    onCheckedChange={(checked) => {
                                      handleEliminateChange(row.id, checked);
                                    }}
                                    disabled={!mappedSelections[row.id]}
                                    className="data-[state=unchecked]:bg-[#e5e7eb] data-[state=checked]:bg-[#007aff] h-5 w-9 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                                    title={
                                      !mappedSelections[row.id] ? 'Map an account first to enable elimination' : ''
                                    }
                                  />
                                ),
                                className: 'px-4 py-4 text-sm text-center',
                              },
                            ]
                          : []),
                      ];

                      return (
                        <tr key={row.id} className={`hover:bg-[#fafbfc] ${!isLastRow ? 'border-b' : ''}`}>
                          {cells.map((cell, cellIndex) => (
                            <td key={cellIndex} className={cell.className}>
                              {cell.content}
                            </td>
                          ))}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
});
