import React from 'react';
import { SiDogecoin } from "react-icons/si";

// Types of animations
export type DogeLoadingType = 
  | 'spinner'    // Spinning Doge
  | 'bounce'     // Bouncing Doge
  | 'thinking'   // Thoughtful Doge with dots
  | 'digging'    // Digging animation
  | 'moon'       // To the moon animation
  | 'pulse';     // Pulsing Doge

// Loading messages with Doge-speak
const loadingPhrases = [
  "Much loading...",
  "Very wait...",
  "So patience...",
  "Wow, data coming...",
  "Many fetch...",
  "Such retrieve...",
  "Amaze transaction...",
  "Very network...",
  "Blockchain verify...",
  "Much progress...",
  "To moon soon...",
  "Doing calculate...",
];

// Expression emojis for Doge
const dogeExpressions = [
  "🐕", "🐶", "🦊", "🌝", "🚀", "🌟", "🪙", "💰"
];

interface DogeLoaderProps {
  type?: DogeLoadingType;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  text?: string;
  showText?: boolean;
  textPosition?: 'top' | 'bottom' | 'right' | 'left';
  autoChangePhrase?: boolean;
  className?: string;
  iconColor?: string;
  fillContainer?: boolean;
}

/**
 * Doge-themed loading component with various animations
 */
export function DogeLoader({
  type = 'spinner',
  size = 'md',
  text,
  showText = true,
  textPosition = 'bottom',
  autoChangePhrase = true,
  className = "",
  iconColor,
  fillContainer = false,
}: DogeLoaderProps) {
  // Auto-rotate through loading phrases
  const [currentPhraseIndex, setCurrentPhraseIndex] = React.useState(
    Math.floor(Math.random() * loadingPhrases.length)
  );
  
  // Auto-rotate through expressions
  const [currentExpression, setCurrentExpression] = React.useState(
    dogeExpressions[Math.floor(Math.random() * dogeExpressions.length)]
  );

  // Change phrases periodically if enabled
  React.useEffect(() => {
    if (!autoChangePhrase) return;
    
    const interval = setInterval(() => {
      setCurrentPhraseIndex(prev => (prev + 1) % loadingPhrases.length);
      
      // Occasionally change expression too
      if (Math.random() > 0.7) {
        setCurrentExpression(dogeExpressions[Math.floor(Math.random() * dogeExpressions.length)]);
      }
    }, 2000);
    
    return () => clearInterval(interval);
  }, [autoChangePhrase]);

  // Determine size class
  const sizeClass = {
    sm: 'h-6 w-6',
    md: 'h-10 w-10',
    lg: 'h-16 w-16',
    xl: 'h-24 w-24',
  }[size];
  
  // Determine font size based on icon size
  const fontSize = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
    xl: 'text-lg',
  }[size];
  
  // Determine display text - custom or auto-changing
  const displayText = text || `${loadingPhrases[currentPhraseIndex]} ${currentExpression}`;

  // Layout class based on text position
  const layoutClass = {
    top: 'flex flex-col-reverse items-center gap-2',
    bottom: 'flex flex-col items-center gap-2',
    left: 'flex flex-row-reverse items-center gap-3',
    right: 'flex flex-row items-center gap-3',
  }[textPosition];
  
  // Animation class based on type
  const animationClass = React.useMemo(() => {
    switch (type) {
      case 'spinner':
        return 'animate-spin';
      case 'bounce':
        return 'animate-bounce';
      case 'thinking':
        return 'dogeloader-thinking';
      case 'digging':
        return 'dogeloader-digging';
      case 'moon':
        return 'dogeloader-moon';
      case 'pulse':
        return 'animate-pulse';
      default:
        return 'animate-spin';
    }
  }, [type]);
  
  // Container class for filling parent if needed
  const containerClass = fillContainer 
    ? 'flex justify-center items-center w-full h-full' 
    : '';

  return (
    <div className={`${containerClass} ${className}`}>
      <div className={layoutClass}>
        <div className={`${animationClass} ${sizeClass}`}>
          {type === 'thinking' ? (
            <div className="relative">
              <SiDogecoin className={`${sizeClass} ${iconColor ? iconColor : 'text-amber-500'}`} />
              <div className="absolute -top-1 -right-1 flex">
                <span className="animate-bounce-delay-1 h-1.5 w-1.5 bg-amber-600 rounded-full mr-0.5"></span>
                <span className="animate-bounce-delay-2 h-1.5 w-1.5 bg-amber-600 rounded-full mr-0.5"></span>
                <span className="animate-bounce-delay-3 h-1.5 w-1.5 bg-amber-600 rounded-full"></span>
              </div>
            </div>
          ) : type === 'digging' ? (
            <div className="relative overflow-hidden">
              <div className="dogeloader-digging-animation">
                <SiDogecoin className={`${sizeClass} ${iconColor ? iconColor : 'text-amber-500'}`} />
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-amber-200 dark:bg-amber-900"></div>
            </div>
          ) : type === 'moon' ? (
            <div className="relative">
              <div className="absolute inset-0 dogeloader-stars">
                <div className="star"></div>
                <div className="star"></div>
                <div className="star"></div>
              </div>
              <div className="dogeloader-moon-animation">
                <SiDogecoin className={`${sizeClass} ${iconColor ? iconColor : 'text-amber-500'}`} />
              </div>
            </div>
          ) : (
            <SiDogecoin className={`${sizeClass} ${iconColor ? iconColor : 'text-amber-500'}`} />
          )}
        </div>
        
        {showText && (
          <div className={`${fontSize} text-amber-800 dark:text-amber-300 font-medium`}>
            {displayText}
          </div>
        )}
      </div>
    </div>
  );
}

// Custom component variations for easy use
export function DogeSpinner(props: Omit<DogeLoaderProps, 'type'>) {
  return <DogeLoader type="spinner" {...props} />;
}

export function DogeBounce(props: Omit<DogeLoaderProps, 'type'>) {
  return <DogeLoader type="bounce" {...props} />;
}

export function DogeThinking(props: Omit<DogeLoaderProps, 'type'>) {
  return <DogeLoader type="thinking" {...props} />;
}

export function DogeDigging(props: Omit<DogeLoaderProps, 'type'>) {
  return <DogeLoader type="digging" {...props} />;
}

export function DogeToMoon(props: Omit<DogeLoaderProps, 'type'>) {
  return <DogeLoader type="moon" {...props} />;
}

export function DogePulse(props: Omit<DogeLoaderProps, 'type'>) {
  return <DogeLoader type="pulse" {...props} />;
}