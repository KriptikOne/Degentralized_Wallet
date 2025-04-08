/**
 * CRITICAL FIX: Utility function to force indicator updates in the DOM
 * This ensures the indicator shows the correct state without requiring a page refresh
 * @param state 'connected', 'cached', or 'disconnected'
 */
export function updateWalletIndicator(state: 'connected' | 'cached' | 'disconnected' | 'connecting' | 'failed'): void {
  // Add small delay to ensure DOM is ready
  setTimeout(() => {
    // Target main indicator
    const mainIndicator = document.getElementById('wallet-indicator-main');
    
    if (mainIndicator) {
      // Reset all states first
      mainIndicator.classList.remove('bg-green-500');
      mainIndicator.classList.remove('bg-yellow-500');
      mainIndicator.classList.remove('opacity-0');
      mainIndicator.classList.remove('animate-pulse');
      
      // Apply appropriate class based on state
      if (state === 'connected') {
        mainIndicator.classList.add('bg-green-500');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to green (connected)');
      } else if (state === 'cached') {
        mainIndicator.classList.add('bg-yellow-500');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to yellow (cached)');
      } else if (state === 'connecting') {
        // For connecting state, use pulsing yellow
        mainIndicator.classList.add('bg-yellow-500', 'animate-pulse');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to pulsing yellow (connecting)');
      } else if (state === 'failed') {
        // For failed state, use red
        mainIndicator.classList.add('bg-red-500');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to red (failed)');
      } else {
        // For disconnected or any other state, hide the indicator
        (mainIndicator as HTMLElement).style.display = 'none';
        console.log('Successfully hid the main wallet indicator (disconnected)');
      }

      // Dispatch event to notify other components of the state change
      window.dispatchEvent(new CustomEvent('wallet_state_updated', {
        detail: { state }
      }));
    } else {
      console.warn('Could not find wallet indicator in DOM');
    }

    // Also update dropdown indicators if they exist
    const dropdownIndicator = document.getElementById('wallet-indicator-dropdown');
    if (dropdownIndicator) {
      dropdownIndicator.classList.remove('bg-green-500');
      dropdownIndicator.classList.remove('bg-yellow-500');
      dropdownIndicator.classList.remove('bg-red-500');
      dropdownIndicator.classList.remove('animate-pulse');
      
      if (state === 'connected') {
        dropdownIndicator.classList.add('bg-green-500');
      } else if (state === 'cached') {
        dropdownIndicator.classList.add('bg-yellow-500');
      } else if (state === 'connecting') {
        dropdownIndicator.classList.add('bg-yellow-500', 'animate-pulse');
      } else if (state === 'failed') {
        dropdownIndicator.classList.add('bg-red-500');
      }
    }
  }, 100);
}

// Register the function globally for external scripts to access
if (typeof window !== 'undefined') {
  (window as any).updateWalletIndicator = updateWalletIndicator;
  console.log('Registered global updateWalletIndicator function');
}