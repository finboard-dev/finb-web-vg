import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import FinboardLogo from '@/../public/images/icons/FinBoardBlackIcon.svg';
import Image from 'next/image';
import { store } from '@/lib/store/store';

interface FinBoardOnboardingProps {
  onSubmit?: (payload: any) => void;
  isLoading?: boolean;
}

const FinBoardOnboarding = ({ onSubmit, isLoading = false }: FinBoardOnboardingProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [accountingFirm, setAccountingFirm] = useState('');
  const [heardAbout, setHeardAbout] = useState('');
  const [timeSpent, setTimeSpent] = useState('');
  const [googleSheetsFamiliarity, setGoogleSheetsFamiliarity] = useState('');
  const [finboardOutcome, setFinboardOutcome] = useState('');
  const [feedbackSharing, setFeedbackSharing] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const orgId = store.getState().user.selectedOrganization?.id;

  const accountingOptions = ['Yes', 'No'];
  const heardAboutOptions = [
    'Google Ads',
    'QuickBook App Store',
    'Google Workspace Marketplace',
    'Social Media (Reddit, etc.)',
    'Friend or Colleague Recommendation',
    'Other',
  ];
  const timeSpentOptions = ['0-4 hours', '4-8 hours', '1-2 days', '2-4 days', '>4 days'];
  const googleSheetsOptions = ['Beginner', 'Intermediate', 'Advanced'];
  const feedbackOptions = ['✓ Yes, happy to if I find value', '✗ No, not at this time'];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Panel */}
      <div className="w-96 bg-primary text-white p-8 pt-12 flex flex-col justify-between">
        <div>
          {/* Logo */}
          <Image src={FinboardLogo} alt="FinBoard Logo" />

          {/* Welcome Text */}
          <div className="mt-8">
            <h1 className="text-2xl font-semibold mb-4 leading-tight">Welcome to your financial command center</h1>
            <p className="text-whitePrimary/65 pt-6 font-inter font-medium text-base leading-[130%] tracking-[-0.04em]">
              We'll ask a few quick questions to customize your FinBoard experience and help you get the most value from
              our platform.
            </p>
          </div>
        </div>

        {/* Bottom Navigation */}
        <div className="space-y-2 mb-2">
          {/* Progress Bar */}
          <div className="w-full bg-gray-600 rounded-full h-2">
            <div
              className="bg-white h-2 rounded-full"
              style={{
                width: currentPage === 1 ? '25%' : currentPage === 2 ? '50%' : currentPage === 3 ? '75%' : '100%',
              }}
            ></div>
          </div>
          {/* Progress Text */}
          <div className="flex justify-between items-center text-sm text-sec">
            <span>Getting Started</span>
            <span>Step {currentPage} of 4</span>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 p-12 bg-white flex flex-col">
        <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col">
          {/* Header */}
          <div className="text-center mb-14">
            <h2 className="text-[34px] font-semibold text-gray-900 mb-2 leading-[130%] tracking-[-0.04em] text-center">
              Let us get to know your business
            </h2>
            <p className="text-gray-500 text-sm">This helps us personalize your experience</p>
          </div>

          {/* Progress */}
          <div className="text-left mb-8">
            <span className="text-[18px] text-sec">{currentPage}/4</span>
          </div>

          {/* Form */}
          <div className="flex-1 space-y-10">
            {currentPage === 1 ? (
              <>
                {/* Question 1 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    Are you an accounting/bookkeeping firm managing multiple clients?
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {accountingOptions.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setAccountingFirm(option)}
                        className="p-3 rounded-xl border border-[#EFF1F5] bg-white text-primary text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{option}</span>
                          {accountingFirm === option && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 2 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    How did you hear about FinBoard?
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {heardAboutOptions.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setHeardAbout(option)}
                        className="p-3 rounded-xl border border-[#EFF1F5] bg-white text-primary text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{option}</span>
                          {heardAbout === option && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : currentPage === 2 ? (
              <>
                {/* Question 1 - Page 2 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    How much time do you or your team typically spend on financial reporting in a month?
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {timeSpentOptions.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setTimeSpent(option)}
                        className="p-3 rounded-xl border border-[#EFF1F5] bg-white text-primary text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{option}</span>
                          {timeSpent === option && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question 2 - Page 2 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    How familiar are you with the Google Sheets ecosystem?
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {googleSheetsOptions.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setGoogleSheetsFamiliarity(option)}
                        className="p-3 rounded-xl border border-[#EFF1F5] bg-white text-primary text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{option}</span>
                          {googleSheetsFamiliarity === option && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : currentPage === 3 ? (
              <>
                {/* Question 1 - Page 3 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    What outcome are you hoping FinBoard will help you achieve?
                  </h3>
                  <textarea
                    value={finboardOutcome}
                    onChange={(e) => setFinboardOutcome(e.target.value)}
                    placeholder="Please share your goals"
                    className="w-full p-3 rounded-xl focus:outline-none border border-[#EFF1F5] bg-white text-primary text-left resize-none"
                    rows={4}
                  />
                </div>

                {/* Question 2 - Page 3 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    If you find Finboard helpful, would you be open to sharing your experience on the QuickBooks App
                    Store? It helps small teams like ours grow through word of mouth.
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {feedbackOptions.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setFeedbackSharing(option)}
                        className="p-3 rounded-xl border border-[#EFF1F5] bg-white text-primary text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{option}</span>
                          {feedbackSharing === option && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Question 1 - Page 4 */}
                <div>
                  <h3 className="text-[18px] font-medium text-primary mb-4 leading-[130%] tracking-[-0.04em]">
                    What is your organization name?
                  </h3>
                  <input
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Enter Organization name"
                    className="w-full p-3 rounded-xl focus:outline-none border border-[#EFF1F5] bg-white text-primary text-left"
                  />
                  <p className="text-sm text-gray-500 mt-2">
                    We will use this name for all the future communication with you
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-auto">
            <Button
              variant="ghost"
              className={`px-8 ${
                currentPage === 1 ? 'text-[#DDE1EB] border-[#DDE1EB]' : 'text-gray-500 border-gray-300'
              } border bg-white`}
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              Back
            </Button>
            <Button
              className="bg-[#0071D3] hover:bg-[#0056A3] text-white px-8 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={
                (currentPage === 1 && (!accountingFirm || !heardAbout)) ||
                (currentPage === 2 && (!timeSpent || !googleSheetsFamiliarity)) ||
                (currentPage === 3 && (!finboardOutcome.trim() || !feedbackSharing)) ||
                (currentPage === 4 && !organizationName.trim())
              }
              onClick={() => {
                if (currentPage === 4) {
                  // Submit the form
                  const payload = {
                    orgId: orgId,
                    orgName: organizationName,
                    userInputs: {
                      'Are you an accounting/bookkeeping firm managing multiple clients?': accountingFirm,
                      'How did you hear about FinBoard?': heardAbout,
                      'How much time do you or your team typically spend on financial reporting in a month?': timeSpent,
                      'How familiar are you with the Google Sheets ecosystem?': googleSheetsFamiliarity,
                      'What outcome are you hoping FinBoard will help you achieve?': finboardOutcome,
                      'If you find Finboard helpful, would you be open to sharing your experience on the QuickBooks App Store? It helps small teams like ours grow through word of mouth.':
                        feedbackSharing,
                      'What is your organization name?': organizationName,
                    },
                  };
                  console.log('Onboarding Form Payload:', payload);
                  console.log('Form Data:', {
                    accountingFirm,
                    heardAbout,
                    timeSpent,
                    googleSheetsFamiliarity,
                    finboardOutcome,
                    feedbackSharing,
                    organizationName,
                  });

                  if (onSubmit) {
                    onSubmit(payload);
                  }
                } else {
                  setCurrentPage(Math.min(4, currentPage + 1));
                }
              }}
            >
              {isLoading ? 'Submitting...' : currentPage === 4 ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinBoardOnboarding;
