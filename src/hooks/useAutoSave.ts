import { useState, useEffect, useRef, useCallback } from 'react';

interface AutoSaveOptions {
  debounceMs?: number;
  onSave: (payload: any) => Promise<any>;
  onError?: (error: any) => void;
  onSuccess?: () => void;
}

interface AutoSaveState {
  isSaving: boolean;
  isSaved: boolean;
  lastSavedPayload: any | null;
  error: string | null;
}

export const useAutoSave = (options: AutoSaveOptions) => {
  const { debounceMs = 2000, onSave, onError, onSuccess } = options;
  
  const [state, setState] = useState<AutoSaveState>({
    isSaving: false,
    isSaved: false,
    lastSavedPayload: null,
    error: null,
  });

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastPayloadRef = useRef<any | null>(null);

  // Deep comparison function to detect real changes
  const hasPayloadChanged = useCallback((newPayload: any, oldPayload: any): boolean => {
    if (!oldPayload) return true;
    
    try {
      // Normalize payloads for comparison (remove any temporary fields)
      const normalizePayload = (payload: any) => {
        if (!payload) return null;
        return JSON.parse(JSON.stringify(payload));
      };
      
      const normalizedNew = normalizePayload(newPayload);
      const normalizedOld = normalizePayload(oldPayload);
      
      return JSON.stringify(normalizedNew) !== JSON.stringify(normalizedOld);
    } catch (error) {
      console.error('Error comparing payloads:', error);
      return true; // If comparison fails, assume there's a change
    }
  }, []);

  // Debounced save function
  const debouncedSave = useCallback((payload: any) => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Check if payload is valid and has content
    if (!payload || !payload.mapping || Object.keys(payload.mapping).length === 0) {
      return;
    }

    // Check if payload has actually changed
    if (!hasPayloadChanged(payload, lastPayloadRef.current)) {
      return;
    }

    // Set saving state
    setState(prev => ({
      ...prev,
      isSaving: true,
      isSaved: false,
      error: null,
    }));

    // Set new timeout
    timeoutRef.current = setTimeout(async () => {
      try {
        await onSave(payload);
        
        setState(prev => ({
          ...prev,
          isSaving: false,
          isSaved: true,
          lastSavedPayload: payload,
          error: null,
        }));

        lastPayloadRef.current = payload;
        onSuccess?.();

        // Reset saved state after 3 seconds
        setTimeout(() => {
          setState(prev => ({
            ...prev,
            isSaved: false,
          }));
        }, 3000);

      } catch (error) {
        console.error('Auto-save failed:', error);
        
        setState(prev => ({
          ...prev,
          isSaving: false,
          isSaved: false,
          error: error instanceof Error ? error.message : 'Save failed',
        }));

        onError?.(error);
      }
    }, debounceMs);
  }, [debounceMs, onSave, onSuccess, onError, hasPayloadChanged]);

  // Manual save function (for immediate saves)
  const manualSave = useCallback(async (payload: any) => {
    // Clear any pending auto-save
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Check if payload is valid and has content
    if (!payload || !payload.mapping || Object.keys(payload.mapping).length === 0) {
      return true;
    }

    // Check if payload has actually changed
    if (!hasPayloadChanged(payload, lastPayloadRef.current)) {
      return true;
    }

    setState(prev => ({
      ...prev,
      isSaving: true,
      isSaved: false,
      error: null,
    }));

    try {
      await onSave(payload);
      
      setState(prev => ({
        ...prev,
        isSaving: false,
        isSaved: true,
        lastSavedPayload: payload,
        error: null,
      }));

      lastPayloadRef.current = payload;
      onSuccess?.();

      // Reset saved state after 3 seconds
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          isSaved: false,
        }));
      }, 3000);

      return true;
    } catch (error) {
      console.error('Manual save failed:', error);
      
      setState(prev => ({
        ...prev,
        isSaving: false,
        isSaved: false,
        error: error instanceof Error ? error.message : 'Save failed',
      }));

      onError?.(error);
      return false;
    }
  }, [onSave, onSuccess, onError, hasPayloadChanged]);

  // Trigger auto-save when payload changes
  const triggerAutoSave = useCallback((payload: any) => {
    if (payload === null) {
      // Clear any pending auto-save
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setState(prev => ({
        ...prev,
        isSaving: false,
        isSaved: false,
      }));
      return;
    }
    debouncedSave(payload);
  }, [debouncedSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    ...state,
    triggerAutoSave,
    manualSave,
  };
}; 