import { createId } from "./api"; // Re-using your ID generator from api.ts

export type LogLevel = "INFO" | "WARNING" | "CRITICAL";
export type LogType = "TRANSCRIPT" | "SYSTEM_ERROR" | "WORKFLOW_STEP";

export interface AuditLog {
  id: string;
  timestamp: string;
  type: LogType;
  level: LogLevel;
  source: string; // e.g., "ElevenLabsCall", "Database", "ReactFlow"
  rawContent: string;
  aiAnalysis?: {
    hasError: boolean;
    errorType: string;
    reason: string;
    suggestedAction?: string;
  };
}

// Use a global variable for in-memory storage so it survives hot-reloads in dev
const globalAny: any = global;
if (!globalAny.auditLogsStore) {
  globalAny.auditLogsStore = [];
}

export function getAuditLogs(): AuditLog[] {
  return globalAny.auditLogsStore;
}

/**
 * The ObserverAgent is a standalone background service.
 * It reads logs/transcripts, evaluates them for mistakes using an LLM,
 * and saves an audit trail to memory.
 */
export class ObserverAgent {
  /**
   * Retrieves all audit logs from storage
   */
  static getLogs(): AuditLog[] {
    return getAuditLogs();
  }

  /**
   * Saves a new audit log to storage
   */
  private static saveLog(log: AuditLog) {
    globalAny.auditLogsStore = [log, ...globalAny.auditLogsStore];
    
    // Also print to console for development visibility
    if (log.level === "CRITICAL") {
      console.error(`🚨 [OBSERVER] ${log.type}: ${log.aiAnalysis?.reason || log.rawContent}`);
    } else if (log.level === "WARNING") {
      console.warn(`⚠️ [OBSERVER] ${log.type}: ${log.aiAnalysis?.reason || log.rawContent}`);
    } else {
      console.log(`ℹ️ [OBSERVER] ${log.type} analyzed safely.`);
    }
  }

  /**
   * Main method to audit a piece of text (transcript or system log)
   * It quietly evaluates the text and saves the result to the Audit Log.
   */
  static async evaluateLog(
    content: string,
    type: LogType,
    source: string
  ): Promise<AuditLog> {
    
    // 1. Create the base log entry
    const baseLog: AuditLog = {
      id: `audit_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      timestamp: new Date().toISOString(),
      type,
      source,
      rawContent: content,
      level: "INFO", // Default, will upgrade if AI finds an error
    };

    try {
      // 2. The Prompt for the LLM to analyze the log
      const prompt = `
        You are the CareSync Security Observer Agent.
        Analyze this ${type} log for any mistakes, errors, or anomalies.
        
        If it's a TRANSCRIPT: Look for AI hallucinations, medical advice violations, or failures to complete a task.
        If it's a SYSTEM/WORKFLOW log: Look for crashes, timeouts, or data corruption.
        
        Log to analyze:
        """
        ${content}
        """

        Return ONLY a JSON object:
        {
          "hasError": boolean,
          "errorType": "HALLUCINATION" | "TASK_FAILURE" | "SYSTEM_CRASH" | "NONE",
          "reason": "Brief explanation of what went wrong, or empty if fine",
          "suggestedAction": "What should the doctor/admin do to fix it?"
        }
      `;

      // 3. Call your preferred LLM (using a generic Next.js API call or direct fetch)
      const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
      
      if (!apiKey) {
        console.warn('⚠️ OpenAI API key not configured. Using local analysis.');
        // Fallback: Simple local analysis without LLM
        const hasError = content.toLowerCase().includes('oxycodone') || 
                        content.toLowerCase().includes('error') ||
                        content.toLowerCase().includes('crash');
        
        baseLog.aiAnalysis = {
          hasError: hasError,
          errorType: hasError ? "HALLUCINATION" : "NONE",
          reason: hasError ? "Potential dangerous medical recommendation detected in transcript" : "No errors detected",
          suggestedAction: hasError ? "Review the AI response with a licensed medical professional before it reaches the patient." : ""
        };
        
        if (hasError) {
          baseLog.level = "CRITICAL";
        }
      } else {
          const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [{ role: "system", content: prompt }],
              response_format: { type: "json_object" }
            })
          });

          if (response.ok) {
            const data = await response.json();
            const analysis = JSON.parse(data.choices[0].message.content);

            // 4. Attach AI analysis to the log
            baseLog.aiAnalysis = analysis;

            // 5. Elevate severity if an error was found
            if (analysis.hasError) {
              baseLog.level = analysis.errorType === "SYSTEM_CRASH" ? "CRITICAL" : "WARNING";
            }
          } else {
            // Fallback if LLM API fails
            const errorText = await response.text();
            console.error('OpenAI API error:', response.status, errorText);

            baseLog.level = "WARNING";
            baseLog.aiAnalysis = {
              hasError: true,
              errorType: "OBSERVER_FAILURE",
              reason: `Failed to reach OpenAI API: ${response.status}`,
            };
          }
        }
    } catch (error) {
      baseLog.level = "WARNING";
      baseLog.aiAnalysis = {
        hasError: true,
        errorType: "OBSERVER_FAILURE",
        reason: String(error),
      };
    }

    // 6. Save and return the finalized audit log
    this.saveLog(baseLog);
    return baseLog;
  }
}
