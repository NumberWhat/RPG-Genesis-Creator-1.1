
export type LogLevel = 'info' | 'error' | 'success' | 'warn';

export interface LogEntry {
  id: string;
  timestamp: number;
  level: LogLevel;
  message: string;
  details?: any;
}

type LogListener = (entry: LogEntry) => void;

class LoggerService {
  private listeners: LogListener[] = [];

  subscribe(listener: LogListener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private emit(entry: LogEntry) {
    this.listeners.forEach(l => l(entry));
  }

  log(level: LogLevel, message: string, details?: any) {
    const entry: LogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      level,
      message,
      details
    };
    
    // Also output to browser console for standard debugging
    const consoleMethod = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    consoleMethod(`[${level.toUpperCase()}] ${message}`, details || '');

    this.emit(entry);
  }

  info(message: string, details?: any) {
    this.log('info', message, details);
  }

  error(message: string, details?: any) {
    this.log('error', message, details);
  }

  success(message: string, details?: any) {
    this.log('success', message, details);
  }
  
  warn(message: string, details?: any) {
    this.log('warn', message, details);
  }
}

export const logger = new LoggerService();
