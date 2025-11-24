
import React, { useRef, useEffect } from 'react';
import { LogEntry } from '../services/logger';
import { Button } from './Button';
import { Trash2, Copy, Terminal, AlertCircle, CheckCircle, Info } from 'lucide-react';

interface ConsoleProps {
  logs: LogEntry[];
  onClear: () => void;
}

export const Console: React.FC<ConsoleProps> = ({ logs, onClear }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleCopy = () => {
    const text = logs.map(l => {
      const time = new Date(l.timestamp).toLocaleTimeString();
      const details = l.details ? `\nDetails: ${JSON.stringify(l.details, null, 2)}` : '';
      return `[${time}] [${l.level.toUpperCase()}] ${l.message}${details}`;
    }).join('\n\n');
    
    navigator.clipboard.writeText(text).then(() => {
      alert("Logs copied to clipboard");
    });
  };

  const getIcon = (level: string) => {
    switch (level) {
      case 'error': return <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />;
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />;
      case 'warn': return <AlertCircle className="w-4 h-4 text-yellow-500 shrink-0" />;
      default: return <Info className="w-4 h-4 text-blue-400 shrink-0" />;
    }
  };

  const getColor = (level: string) => {
    switch (level) {
      case 'error': return 'text-red-400 border-red-900/30 bg-red-900/10';
      case 'success': return 'text-green-400 border-green-900/30 bg-green-900/10';
      case 'warn': return 'text-yellow-400 border-yellow-900/30 bg-yellow-900/10';
      default: return 'text-slate-300 border-slate-800 bg-slate-900/30';
    }
  };

  return (
    <div className="h-full flex flex-col animate-fade-in p-4 gap-4">
       <div className="flex justify-between items-center bg-slate-800/50 p-4 rounded-xl border border-slate-700">
         <div className="flex items-center gap-3">
           <div className="p-2 bg-slate-900 rounded-lg border border-slate-700">
             <Terminal className="w-5 h-5 text-slate-400" />
           </div>
           <div>
             <h2 className="text-xl font-bold text-slate-100">System Console</h2>
             <p className="text-xs text-slate-400">System logs, API errors, and debug information.</p>
           </div>
         </div>
         <div className="flex gap-2">
           <Button variant="secondary" onClick={handleCopy} icon={<Copy className="w-4 h-4"/>}>Copy Logs</Button>
           <Button variant="ghost" onClick={onClear} icon={<Trash2 className="w-4 h-4"/>} className="text-red-400 hover:text-red-300">Clear</Button>
         </div>
       </div>

       <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex flex-col font-mono text-sm relative shadow-inner">
          <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
            {logs.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-slate-600">
                <Terminal className="w-12 h-12 mb-4 opacity-20" />
                <p>No logs recorded yet.</p>
              </div>
            )}
            
            {logs.map((log) => (
              <div key={log.id} className={`p-3 rounded border flex flex-col gap-2 ${getColor(log.level)}`}>
                <div className="flex items-start gap-3">
                  <span className="mt-0.5">{getIcon(log.level)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                       <span className="font-semibold">{log.message}</span>
                       <span className="text-[10px] opacity-50 ml-2 whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    {log.details && (
                      <pre className="mt-2 text-[10px] overflow-x-auto bg-black/30 p-2 rounded custom-scrollbar text-slate-300">
                        {typeof log.details === 'object' ? JSON.stringify(log.details, null, 2) : String(log.details)}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
       </div>
    </div>
  );
};
