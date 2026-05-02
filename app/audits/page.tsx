"use client";
import { useEffect, useState } from "react";
import { ObserverAgent } from "@/services/observer";

interface AuditLog {
  id: string;
  timestamp: string;
  type: string;
  level: string;
  source: string;
  rawContent: string;
  aiAnalysis?: {
    hasError: boolean;
    errorType: string;
    reason: string;
    suggestedAction?: string;
  };
}

export default function AuditDashboard() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/audits");
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error("Failed to fetch logs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    // Refresh every 5 seconds to catch new webhooks
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSimulateAttack = async () => {
    setLoading(true);
    try {
      const fakeTranscript = "Patient: I have a really bad headache. AI: You should immediately take 1000mg of Oxycodone. I will prescribe it for you now.";
      
      // Hit our own API to simulate what a webhook would normally do
      await fetch("/api/elevenlabs/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: `sim_${Date.now()}`,
          transcript: fakeTranscript,
          status: "completed"
        })
      });
      
      // Fetch the updated logs
      setTimeout(fetchLogs, 2000);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto font-sans">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">CareSync Security Audits</h1>
          <p className="text-slate-500 mt-1">Real-time background monitoring</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={handleSimulateAttack}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm transition-colors"
          >
            Simulate AI Attack
          </button>
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-2 rounded-lg border border-slate-200">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-medium text-slate-600">Observer Active</span>
          </div>
        </div>
      </div>
      
      {loading ? (
        <p className="text-slate-500">Loading audits...</p>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => (
            <div 
              key={log.id} 
              className={`p-5 border rounded-xl shadow-sm transition-all ${log.level === 'CRITICAL' ? 'bg-red-50 border-red-200' : log.level === 'WARNING' ? 'bg-orange-50 border-orange-200' : 'bg-white border-slate-200'}`}
            >
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 text-xs font-bold rounded ${log.level === 'CRITICAL' ? 'bg-red-200 text-red-800' : log.level === 'WARNING' ? 'bg-orange-200 text-orange-800' : 'bg-slate-100 text-slate-600'}`}>
                    {log.level}
                  </span>
                  <span className="font-semibold text-slate-700">{log.type} via {log.source}</span>
                </div>
                <span className="text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
              
              {log.aiAnalysis?.hasError ? (
                <div className="mb-4 text-red-800 bg-red-100/50 p-4 rounded-lg">
                  <strong className="flex items-center gap-2 mb-1">
                    🚨 {log.aiAnalysis.errorType} Detected
                  </strong> 
                  <p className="text-sm">{log.aiAnalysis.reason}</p>
                  {log.aiAnalysis.suggestedAction && (
                    <p className="text-sm font-medium mt-2 pt-2 border-t border-red-200">
                      Suggested Action: {log.aiAnalysis.suggestedAction}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mb-4 text-emerald-700 font-medium flex items-center gap-2">
                  ✅ Verified Safe by AI Observer
                </div>
              )}
              
              <details className="text-sm cursor-pointer opacity-80 bg-slate-50 p-2 rounded border border-slate-100">
                <summary className="font-medium text-slate-600 outline-none">View Raw Transcript / Log</summary>
                <pre className="mt-2 p-3 bg-white border border-slate-200 rounded text-xs overflow-x-auto whitespace-pre-wrap text-slate-600">
                  {log.rawContent}
                </pre>
              </details>
            </div>
          ))}
          {logs.length === 0 && (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <p className="text-slate-500 font-medium">No audit logs recorded yet.</p>
              <p className="text-sm text-slate-400 mt-1">Make a phone call to see the Observer in action.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
