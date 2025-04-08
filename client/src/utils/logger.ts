/**
 * Logger utility with configurable verbosity
 * 
 * This utility wraps console methods to allow controlling the verbosity
 * of the application logs. This helps reduce console noise while still
 * allowing important messages to be displayed.
 */

// Verbosity levels
export enum LogLevel {
  NONE = 0,    // No logging
  ERROR = 1,   // Only errors
  WARN = 2,    // Errors and warnings
  INFO = 3,    // Errors, warnings, and important info
  DEBUG = 4,   // All except verbose debug
  VERBOSE = 5  // Everything
}

// Current log level - can be changed dynamically
let currentLogLevel = LogLevel.INFO;

// Enable debug mode with URL param: ?debug=true
// or localStorage flag
if (
  typeof window !== 'undefined' && 
  (window.location.search.includes('debug=true') || 
   localStorage.getItem('debug_mode') === 'true')
) {
  currentLogLevel = LogLevel.VERBOSE;
}

/**
 * Set the current log level
 * @param level The log level to set
 */
export function setLogLevel(level: LogLevel): void {
  currentLogLevel = level;
  logger.info(`Log level set to ${LogLevel[level]}`);
}

/**
 * Get the current log level
 * @returns The current log level
 */
export function getLogLevel(): LogLevel {
  return currentLogLevel;
}

// Random sampling to reduce redundant log messages
// This allows a consistent subsetting of log messages
// without totally eliminating categories
const SAMPLE_RATES = {
  CACHE_USAGE: 0.05,  // Only log ~5% of cache usage events
  UI_UPDATES: 0.2,    // Log ~20% of UI update events
  FETCHING: 0.2,      // Log ~20% of data fetch events
  CONNECTION: 0.5,    // Log ~50% of connection events (more important)
  WALLET: 0.5,        // Log ~50% of wallet events (more important)
};

/**
 * Determine if a particular log message should be shown based on sampling
 * @param category The category of log message
 * @returns True if the message should be logged
 */
export function shouldLogBySampling(category: keyof typeof SAMPLE_RATES): boolean {
  return Math.random() < SAMPLE_RATES[category];
}

// The actual logger object with console proxies
export const logger = {
  /**
   * Log error messages (always shown if LogLevel > NONE)
   */
  error: (...args: any[]): void => {
    if (currentLogLevel >= LogLevel.ERROR) {
      console.error(...args);
    }
  },
  
  /**
   * Log warning messages (shown if LogLevel >= WARN)
   */
  warn: (...args: any[]): void => {
    if (currentLogLevel >= LogLevel.WARN) {
      console.warn(...args);
    }
  },
  
  /**
   * Log important information (shown if LogLevel >= INFO)
   */
  info: (...args: any[]): void => {
    if (currentLogLevel >= LogLevel.INFO) {
      console.log(...args);
    }
  },
  
  /**
   * Log debug information (shown if LogLevel >= DEBUG)
   */
  debug: (...args: any[]): void => {
    if (currentLogLevel >= LogLevel.DEBUG) {
      console.log(...args);
    }
  },
  
  /**
   * Log verbose debug information (shown if LogLevel >= VERBOSE)
   */
  verbose: (...args: any[]): void => {
    if (currentLogLevel >= LogLevel.VERBOSE) {
      console.log(...args);
    }
  },
  
  /**
   * Log message with sampling to reduce console noise
   * @param category Category to sample by (from SAMPLE_RATES)
   * @param args Arguments to log
   */
  sampled: (category: keyof typeof SAMPLE_RATES, ...args: any[]): void => {
    if (currentLogLevel >= LogLevel.INFO && shouldLogBySampling(category)) {
      console.log(...args);
    }
  }
};

// Export the logger as default and named export
export default logger;