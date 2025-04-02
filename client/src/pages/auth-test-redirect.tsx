import React, { useEffect } from 'react';
import { useLocation } from 'wouter';

export default function AuthTestRedirect() {
  const [_, navigate] = useLocation();

  useEffect(() => {
    // Redirect to auth-test-page
    navigate('/auth-test-page');
  }, [navigate]);

  return (
    <div className="flex justify-center items-center h-screen">
      <p>Redirecting to authentication test page...</p>
    </div>
  );
}