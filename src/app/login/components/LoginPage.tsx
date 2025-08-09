import Link from 'next/link';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import intuitButton from '../../../../public/buttons/Sign_in_with_Intuit_SVG/Sign_in_blue_btn_tall_default.svg';
import hoverIntuitButton from '../../../../public/buttons/Sign_in_with_Intuit_SVG/Sign_in_blue_btn_tall_hover.svg';
import finboardLogo from '../../../../public/images/icons/FinBoardBlackIcon.svg';
import { DevLoginForm } from './DevLoginForm';
import { Separator } from '@/components/ui/separator';
import { useAppDispatch } from '@/lib/store/hooks';
import { setUserData, setCompanies } from '@/lib/store/slices/userSlice';
import { getCurrentCompany, getAllCompany } from '@/lib/api/allCompany';
import { setAuthCookies } from '@/lib/auth/tokenUtils';

interface LoginPageProps {
  handleIntuitLogin: () => void;
  isLoading: boolean;
}

export const LoginPage = ({ handleIntuitLogin, isLoading }: LoginPageProps) => {
  const [isLocalhost, setIsLocalhost] = useState(false);
  const [isDevLoading, setIsDevLoading] = useState(false);
  const dispatch = useAppDispatch();

  useEffect(() => {
    setIsLocalhost(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  }, []);

  // Normalize nested selectedOrganization to flattened structure
  const transformSelectedOrganization = (selectedOrg: any) => {
    if (!selectedOrg) return null;
    const orgData = selectedOrg.organization;
    const roleData = selectedOrg.role;
    return {
      id: orgData.id,
      name: orgData.name,
      legalName: orgData.legalName,
      status: orgData.status,
      enabledFeatures: orgData.enabledFeatures || [],
      billingEmail: orgData.billingEmail,
      contactEmail: orgData.contactEmail,
      companies: [],
      role: {
        id: roleData.id,
        name: roleData.name,
        key: roleData.key,
        canManageUsers: roleData.canManageUsers,
        canManageQuickBooks: roleData.canManageQuickBooks,
      },
    };
  };

  const handleDevLogin = async (email: string, password: string) => {
    setIsDevLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_DEV}/auth/dev-login?email=${email}&superPassword=${password}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log('Dev login successful:', result);

        // Set auth cookie if token present
        if (result?.token?.accessToken) {
          setAuthCookies(result.token.accessToken);
        }

        // If both selectedCompany and selectedOrganization exist -> hydrate company data and go home
        if (result?.user?.selectedCompany?.id && result?.user?.selectedOrganization) {
          try {
            const [currentCompanyData, allCompaniesData] = await Promise.allSettled([
              getCurrentCompany(result.user.selectedCompany.id),
              getAllCompany(),
            ]);

            let finalSelectedCompany = result.user.selectedCompany;
            if (currentCompanyData.status === 'fulfilled') {
              const companyData = (currentCompanyData as any).value?.data || (currentCompanyData as any).value;
              if (companyData && companyData.id) {
                finalSelectedCompany = {
                  ...companyData,
                  name: companyData.companyName || companyData.name,
                  status: companyData.isActive ? 'ACTIVE' : 'INACTIVE',
                };
              }
            }

            let companiesArray: any[] = [];
            if (allCompaniesData.status === 'fulfilled') {
              const companies = (allCompaniesData as any).value?.data || (allCompaniesData as any).value;
              if (Array.isArray(companies)) {
                companiesArray = companies.map((company: any) => ({
                  ...company,
                  name: company.companyName || company.name,
                  status: company.isActive ? 'ACTIVE' : 'INACTIVE',
                }));
              }
            }

            const transformedSelectedOrganization = transformSelectedOrganization(result.user?.selectedOrganization);

            const updatedUserData = {
              token: result.token,
              user: result.user,
              selectedOrganization: transformedSelectedOrganization,
              selectedCompany: finalSelectedCompany,
            };

            dispatch(setUserData(updatedUserData as any));
            if (companiesArray.length > 0) {
              dispatch(setCompanies(companiesArray));
            }

            // Indicate selected company
            document.cookie = 'has_selected_company=true; path=/; SameSite=Lax; Secure';

            // Redirect home
            window.location.href = '/';
          } catch (error) {
            console.error('Error fetching company data (dev login):', error);

            const transformedSelectedOrganization = transformSelectedOrganization(result.user?.selectedOrganization);
            const updatedUserData = {
              token: result.token,
              user: result.user,
              selectedOrganization: transformedSelectedOrganization,
              selectedCompany: result.user.selectedCompany,
            };
            dispatch(setUserData(updatedUserData as any));

            window.location.href = '/';
          }
        } else {
          // No selectedCompany/selectedOrganization -> set basic user and go to org selection
          const transformedSelectedOrganization = transformSelectedOrganization(result.user?.selectedOrganization);
          const updatedUserData = {
            token: result.token,
            user: result.user,
            selectedOrganization: transformedSelectedOrganization,
          };
          dispatch(setUserData(updatedUserData as any));

          window.location.href = '/organization-selection';
        }
      } else {
        console.error('Dev login failed:', response.statusText);
        alert('Login failed. Please check your credentials.');
      }
    } catch (error) {
      console.error('Dev login error:', error);
      alert('Login failed. Please try again.');
    } finally {
      setIsDevLoading(false);
    }
  };
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white relative">
      <div className="flex w-full max-w-max flex-col items-center justify-center px-4">
        <div className="mb-8 flex flex-col items-center space-y-4 text-center">
          <Image src={finboardLogo} alt="FinBoard Logo" className="w-16 h-16 mb-6" priority />
          <h1 className="text-3xl font-bold">👋 Hi, Welcome to FinBoard</h1>
          <p className="text-muted-foreground">Streamline your financial workflows</p>
        </div>
        <div className="space-y-6 mt-8 w-full max-w-md">
          {isLocalhost && (
            <>
              <DevLoginForm onLogin={handleDevLogin} isLoading={isDevLoading} />

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
            </>
          )}

          <div className="flex justify-center">
            <button
              onClick={handleIntuitLogin}
              disabled={isLoading}
              className={`relative group ${isLoading ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
            >
              {isLoading ? (
                <div className="relative w-[201px] h-[48px] bg-[#3182ce] rounded-md flex items-center justify-center transition-colors duration-200">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  </div>
                </div>
              ) : (
                <>
                  <Image src={intuitButton} alt="Sign in with Intuit" className="group-hover:opacity-0" priority />
                  <Image
                    src={hoverIntuitButton}
                    alt="Sign in with Intuit"
                    className="absolute top-0 left-0 opacity-0 group-hover:opacity-100"
                    priority
                  />
                </>
              )}
            </button>
          </div>
        </div>
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            By signing in, you agree to our{' '}
            <Link
              href="https://finboard.ai/terms"
              className="text-[#3182ce] hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link
              href="http://finboard.ai/privacy"
              className="text-[#3182ce] hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Privacy Policy
            </Link>
          </p>
        </div>
        <div className="mt-auto pt-16 text-center text-sm w-full text-gray-500 absolute bottom-16">
          <p>© 2025 FinBoard</p>
        </div>
      </div>
    </div>
  );
};
