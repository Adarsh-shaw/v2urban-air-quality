import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bot,
  ChevronDown,
  ChevronUp,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { askAssistantApi } from '../services/api';
import type {
  ChatMessage,
  EnvironmentalData,
  LocationInfo,
  StructuredAIRecommendation,
} from '../types/airaware';

interface AIAssistantPanelProps {
  mode: 'docked' | 'full';
  env: EnvironmentalData | null;
  location: LocationInfo;
  profileId: string;
  onCloseDocked?: () => void;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
}

const STARTER_PROMPTS = [
  'Is it safe to go outside today?',
  'What precautions should my family take?',
  'How can I improve indoor air quality?',
  'What is the safest time for outdoor exercise?',
  'How can I reduce my carbon footprint?',
];

export function AIAssistantPanel({
  mode,
  env,
  location,
  profileId,
  onCloseDocked,
  initialPrompt,
  onConsumeInitialPrompt,
}: AIAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});

  // Auto-submit if triggered from a Quick Action
  if (initialPrompt && !loading) {
    const promptToSend = initialPrompt;
    onConsumeInitialPrompt?.();
    void submitQuestion(promptToSend);
  }

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const recommendation = await askAssistantApi({
        query: trimmed,
        location,
        profileId,
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        structured: recommendation,
        timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini AI service.';
      const errMsg: ChatMessage = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        error: message,
        timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(input);
  };

  const renderStructuredCard = (msgId: string, rec: StructuredAIRecommendation) => {
    const isExpanded = expandedDetails[msgId] ?? false;

    return (
      <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
            Environmental Context
          </p>
          <p className="leading-relaxed">{rec.environmentalContext}</p>
        </div>

        <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            Key Risk Identified
          </p>
          <p className="mt-0.5 text-slate-600 dark:text-slate-300">{rec.identifiedProblem}</p>
        </div>

        <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800 space-y-2.5">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Recommended Actions
          </p>
          {rec.recommendedActions.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70"
            >
              <p className="font-semibold text-slate-900 dark:text-white">
                {idx + 1}. {item.action}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="font-medium text-slate-800 dark:text-slate-200">Why it matters: </span>
                {item.whyItMatters}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                <span className="font-medium">Expected benefit: </span>
                {item.expectedBenefit} ({item.estimatedImpact})
              </p>
              <p className="mt-1 text-xs text-sky-700 dark:text-sky-400">
                <span className="font-medium">Low-cost option: </span>
                {item.lowResourceAlternative}
              </p>
            </div>
          ))}
        </div>

        <div>
          <button
            type="button"
            onClick={() =>
              setExpandedDetails((prev) => ({ ...prev, [msgId]: !isExpanded }))
            }
            className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{isExpanded ? 'Hide confidence & medical notice' : 'Confidence, limitations & medical notice'}</span>
          </button>

          {isExpanded && (
            <div className="mt-2 space-y-1.5 rounded-xl bg-amber-50/70 p-2.5 text-xs text-slate-700 dark:bg-amber-950/30 dark:text-slate-300">
              <p>
                <span className="font-semibold">Confidence & limitations: </span>
                {rec.confidenceAndLimitations}
              </p>
              <p className="flex items-start gap-1.5 text-amber-900 dark:text-amber-300">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{rec.medicalDisclaimer}</span>
              </p>
            </div>
          )}
        </div>

        {rec.followUpSuggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {rec.followUpSuggestions.map((sugg, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => void submitQuestion(sugg)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {sugg}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="AI Clean Air Assistant"
      className={`flex flex-col border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 ${
        mode === 'docked'
          ? 'h-full rounded-2xl border shadow-xs'
          : 'min-h-[calc(100vh-8.5rem)] rounded-2xl border shadow-xs'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              AI Assistant
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {env
                ? `${location.name} · AQI ${env.aqi} (${env.severity.shortLabel})`
                : `${location.name} · Context Ready`}
            </p>
          </div>
        </div>
        {mode === 'docked' && onCloseDocked && (
          <button
            type="button"
            onClick={onCloseDocked}
            aria-label="Collapse AI Assistant panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 clean-scroll">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
                <Bot className="h-4 w-4" aria-hidden="true" />
                <span>Personalized Clean Air Guidance</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {env
                  ? `Currently monitoring ${location.name} at AQI ${env.aqi} (${env.severity.shortLabel}, PM2.5 ${env.pollutants.pm25} µg/m³). Ask about safe outdoor windows, family precautions, indoor filtration, or lower-emission swaps.`
                  : `Ask about local air quality safety, family precautions, indoor ventilation, or carbon-saving alternatives for ${location.name}.`}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Suggested Questions
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submitQuestion(prompt)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-slate-700"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {m.role === 'user' ? (
                <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-sky-600 px-3.5 py-2.5 text-sm text-white">
                  <p>{m.text}</p>
                </div>
              ) : m.error ? (
                <div className="w-full rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Unable to complete AI request</p>
                      <p className="mt-1 leading-relaxed">{m.error}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full rounded-2xl rounded-tl-xs border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                  {m.structured && renderStructuredCard(m.id, m.structured)}
                </div>
              )}
              <span className="mt-1 px-1 text-[10px] text-slate-400 font-mono-num">
                {m.timestamp}
              </span>
            </div>
          ))
        )}

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-400">
              <Sparkles className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Analyzing live telemetry and household preferences...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Footer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-100 p-3 dark:border-slate-800"
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 focus-within:border-sky-500 focus-within:bg-white dark:border-slate-700 dark:bg-slate-800 dark:focus-within:bg-slate-900">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about outdoor safety, masks, indoor air..."
            aria-label="Ask AI Clean Air Assistant"
            maxLength={500}
            className="w-full bg-transparent py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={loading || input.trim().length < 2}
            aria-label="Send question"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white transition-colors hover:bg-sky-700 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-slate-400 dark:text-slate-500">
          Evidence-based guidance grounded in local telemetry · Not medical advice.
        </p>
      </form>
    </section>
  );
}
