'use client';

import React, { useEffect } from 'react';
import { intuitSSOLogin, ssoLogin } from '@/lib/api/intuitService';
import { SSO_LOGIN } from '@/constants';
import { useSearchParams } from 'next/navigation';
import { clearUserData } from '@/lib/store/slices/userSlice';
import { useAppDispatch } from '@/lib/store/hooks';

const page = () => {
  const [isLoading, setIsLoading] = React.useState(false);
  const [isError, setIsError] = React.useState(false);
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const realmId = searchParams.get('realmid') || '';

  const handleInuitLoginClick = async () => {
    try {
      setIsLoading(true);
      const redirectUrl = await intuitSSOLogin(SSO_LOGIN, realmId);
      if (redirectUrl) {
        window.location.href = redirectUrl;
      } else {
        setIsError(true);
        console.error('No redirect URL provided');
        setIsLoading(false);
      }
    } catch (error) {
      console.error(error);
      setIsError(true);
      setIsLoading(false);
    }
  };

  const handleSSOLogin = async () => {
    if (realmId) {
      dispatch(clearUserData());
      await handleInuitLoginClick();
    }
  };

  useEffect(() => {
    if (realmId) {
      handleSSOLogin();
    }
  }, [realmId]);

  if (!realmId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center max-w-md mx-auto p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No realmId provided</h2>
          <p className="text-gray-600 mb-6">We encountered an error while processing your request. Please try again.</p>
        </div>
        <div className="space-x-4">
          <button
            onClick={() => window.location.reload()}
            className="bg-[#0077C5] text-white px-6 py-2 rounded-md hover:bg-[#0077C5]/80 transition-colors"
          >
            Refresh Page
          </button>
          <button
            onClick={() => (window.location.href = '/login')}
            className="bg-transparent text-[#0077C5] px-6 py-2 rounded-md border border-[#0077C5] transition-colors"
          >
            Manual Login
          </button>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center max-w-md mx-auto p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-600 mb-6">We encountered an error while processing your request. Please try again.</p>
          <div className="space-x-4">
            <button
              onClick={() => window.location.reload()}
              className="bg-primary text-white px-6 py-2 rounded-md hover:bg-primary/80 transition-colors"
            >
              Refresh Page
            </button>
            <button
              onClick={() => (window.location.href = '/login')}
              className="bg-[#0077C5] text-white px-6 py-2 rounded-md hover:bg-[#0077C5]/80 transition-colors"
            >
              Manual Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p className="text-gray-600 text-lg">{isLoading ? 'Redirecting...' : 'Authenticating...'}</p>
        <p className="text-gray-400 text-sm mt-2">
          {isLoading
            ? 'Please wait while we redirect you to your destination'
            : 'Please wait while we set up your account'}
        </p>
      </div>
    </div>
  );
};

export default page;
