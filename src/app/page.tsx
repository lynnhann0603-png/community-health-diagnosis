"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";
import dynamic from "next/dynamic";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

interface ChatMessage {
  id: number;
  timestamp: string;
  user: string;
  content: string;
  type: string;
}

interface FetchResult {
  total: number;
  stats: Record<string, number>;
  messages: ChatMessage[];
  fetchedAt: string;
}

type Step = "idle" | "fetched" | "analyzing" | "analyzed" | "pushing";

export default function Home() {
  const [step, setStep] = useState<Step>("idle");
  const [fetchResult, setFetchResult] = useState<FetchResult | null>(null);
  const [report, setReport] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [analyzeLoading, setAnalyzeLoading] = useState(false);

  // --- 模块A: 拉取 Mock 数据 ---
  const handleFetchData = useCallback(async () => {
    setLoading(true);
    toast.info("正在拉取社群聊天数据...");
    try {
      const res = await fetch("/api/fetch-mock-data");
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setFetchResult(data);
      setStep("fetched");
      toast.success(`成功拉取 ${data.total} 条消息`);
    } catch (err: any) {
      toast.error(`拉取失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- 模块B: AI 分析 ---
  const handleAnalyze = useCallback(async () => {
    if (!fetchResult) return;
    setAnalyzeLoading(true);
    setStep("analyzing");
    toast.info("AI 正在分析聊天数据，请稍候...");
    try {
      const res = await fetch("/api/analyze-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: fetchResult.messages }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setReport(data.report);
      setStep("analyzed");
      toast.success("诊断报告生成完毕！可编辑后推送");
    } catch (err: any) {
      toast.error(`分析失败: ${err.message}`);
      setStep("fetched");
    } finally {
      setAnalyzeLoading(false);
    }
  }, [fetchResult]);

  // --- 模块C: 推送企微 ---
  const handlePush = useCallback(async () => {
    if (!report.trim()) {
      toast.warning("报告内容为空，无法推送");
      return;
    }
    setStep("pushing");
    toast.info("正在推送至企微群...");
    try {
      const res = await fetch("/api/push-wecom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: report }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success("报告已成功推送至企微群！");
      setStep("analyzed");
    } catch (err: any) {
      toast.error(`推送失败: ${err.message}`);
      setStep("analyzed");
    }
  }, [report]);

  // 统计数据颜色映射
  const typeColors: Record<string, string> = {
    闲聊: "bg-blue-100 text-blue-700",
    求助咨询: "bg-amber-100 text-amber-700",
    违规广告: "bg-red-100 text-red-700",
    负面情绪: "bg-orange-100 text-orange-700",
    运营公告: "bg-green-100 text-green-700",
  };

  const typeIcons: Record<string, string> = {
    闲聊: "💬",
    求助咨询: "❓",
    违规广告: "🚨",
    负面情绪: "😟",
    运营公告: "📢",
  };

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold">
              诊
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                社群健康度智能诊断系统
              </h1>
              <p className="text-xs text-gray-500">
                AI-Powered Community Health Diagnosis
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                step === "idle"
                  ? "bg-gray-100 text-gray-600"
                  : step === "analyzing"
                  ? "bg-blue-100 text-blue-600"
                  : step === "analyzed"
                  ? "bg-green-100 text-green-600"
                  : "bg-amber-100 text-amber-600"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  step === "idle"
                    ? "bg-gray-400"
                    : step === "analyzing"
                    ? "bg-blue-500 pulse-dot"
                    : step === "analyzed"
                    ? "bg-green-500"
                    : "bg-amber-500 pulse-dot"
                }`}
              />
              {step === "idle"
                ? "等待数据"
                : step === "fetched"
                ? "数据就绪"
                : step === "analyzing"
                ? "AI 分析中"
                : step === "analyzed"
                ? "报告就绪"
                : "推送中"}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* =========== 模块A: 数据接入监控区 =========== */}
        <section className="bg-white rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border)] flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <span className="text-2xl">📡</span> 数据接入监控
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                拉取 Mock 社群聊天数据并查看统计概览
              </p>
            </div>
            <button
              onClick={handleFetchData}
              disabled={loading}
              className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium text-sm hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md active:scale-95"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  拉取中...
                </span>
              ) : (
                "拉取数据"
              )}
            </button>
          </div>

          <div className="p-6">
            {!fetchResult && !loading && (
              <div className="text-center py-12 text-gray-400">
                <div className="text-5xl mb-4">📭</div>
                <p className="text-lg">暂无数据，点击上方按钮拉取</p>
              </div>
            )}

            {loading && (
              <div className="space-y-4">
                <div className="grid grid-cols-5 gap-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="skeleton h-24 rounded-xl" />
                  ))}
                </div>
                <div className="skeleton h-4 w-3/4 rounded" />
                <div className="skeleton h-4 w-1/2 rounded" />
              </div>
            )}

            {fetchResult && !loading && (
              <div className="space-y-6">
                {/* 统计卡片 */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {Object.entries(fetchResult.stats).map(([type, count]) => (
                    <div
                      key={type}
                      className={`rounded-xl p-4 ${
                        typeColors[type] || "bg-gray-100 text-gray-700"
                      } transition-transform hover:scale-105`}
                    >
                      <div className="text-2xl mb-1">
                        {typeIcons[type] || "📄"}
                      </div>
                      <div className="text-2xl font-bold">{count}</div>
                      <div className="text-xs mt-0.5 opacity-80">{type}</div>
                    </div>
                  ))}
                </div>

                {/* 消息总数和时间 */}
                <div className="flex items-center justify-between text-sm text-gray-500 px-1">
                  <span>
                    共 <strong className="text-gray-700">{fetchResult.total}</strong> 条消息
                  </span>
                  <span>拉取时间: {new Date(fetchResult.fetchedAt).toLocaleString("zh-CN")}</span>
                </div>

                {/* 消息预览 */}
                <div className="border border-[var(--border)] rounded-xl overflow-hidden">
                  <div className="bg-gray-50 px-4 py-2.5 border-b border-[var(--border)] text-sm font-medium text-gray-600">
                    消息预览（最近 10 条）
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
                    {fetchResult.messages.slice(-10).map((msg) => (
                      <div
                        key={msg.id}
                        className="px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors"
                      >
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded text-xs font-medium ${
                            typeColors[msg.type] || "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {msg.type}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-gray-800 text-sm">
                            {msg.user}
                          </span>
                          <span className="text-gray-400 text-xs ml-2">
                            {msg.timestamp}
                          </span>
                          <p className="text-gray-600 text-sm mt-0.5 truncate">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =========== 模块B: AI 诊断面板 + 编辑器 =========== */}
        <section className="bg-white rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border)] flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <span className="text-2xl">🤖</span> AI 诊断分析
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                生成报告 → 人工审核编辑 → 推送至企微群
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleAnalyze}
                disabled={!fetchResult || analyzeLoading}
                className="px-5 py-2.5 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-medium text-sm hover:from-purple-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md active:scale-95"
              >
                {analyzeLoading ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    分析中...
                  </span>
                ) : (
                  "开始诊断"
                )}
              </button>
              <button
                onClick={handlePush}
                disabled={!report.trim() || step === "pushing"}
                className="px-5 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium text-sm hover:from-green-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md active:scale-95"
              >
                {step === "pushing" ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    推送中...
                  </span>
                ) : (
                  "推送企微"
                )}
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* 分析进度条 */}
            {analyzeLoading && (
              <div className="mb-6 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-purple-600 font-medium flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    DeepSeek AI 正在深度分析社群数据...
                  </span>
                  <span className="text-gray-400 text-xs">预计 15-30 秒</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full progress-bar" />
                </div>
              </div>
            )}

            {/* 无报告占位 */}
            {!report && !analyzeLoading && (
              <div className="text-center py-16 text-gray-400">
                <div className="text-5xl mb-4">📝</div>
                <p className="text-lg">
                  {fetchResult
                    ? '数据已就绪，点击"开始诊断"生成报告'
                    : "请先拉取数据，再进行 AI 诊断"}
                </p>
              </div>
            )}

            {/* Markdown 编辑器 */}
            {report && !analyzeLoading && (
              <div data-color-mode="light">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm text-gray-500">
                    ✏️ 可直接编辑报告内容，编辑完成后点击"推送企微"
                  </span>
                  <span className="text-xs text-gray-400">
                    {report.length} 字符
                  </span>
                </div>
                <MDEditor
                  value={report}
                  onChange={(val) => setReport(val || "")}
                  height={600}
                  preview="live"
                />
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-gray-400 border-t border-[var(--border)] mt-8">
        社群健康度智能诊断系统 MVP · Powered by DeepSeek AI
      </footer>
    </div>
  );
}
