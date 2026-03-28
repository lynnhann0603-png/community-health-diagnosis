import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const SYSTEM_PROMPT = `你是一位资深社群运营专家，擅长通过聊天记录分析社群健康状况。
请根据以下聊天记录，生成一份结构化的社群健康诊断报告。

输出格式要求（严格使用 Markdown）：

# 🏥 社群健康度诊断报告

## 📊 基础数据概览
- 分析消息总数、时间范围、活跃用户数等

## 🚨 违规风险预警
- 列出所有违规/广告消息，标注用户和内容摘要
- 给出风险等级（高/中/低）和处理建议

## ❓ 高频求助 Top3
- 提取最常见的3类求助问题
- 给出每类问题的出现频次和建议回复模板

## 🌡️ 情绪与活跃度分析
- 正面/中性/负面情绪占比
- 活跃度趋势评估
- 重点关注的负面情绪用户

## 💡 运营优化建议
- 给出3-5条具体可执行的运营改进建议
- 建议按优先级排序

## 📈 健康度评分
- 给出总体健康度评分（1-100分）
- 各维度得分：内容质量、互动活跃度、风险控制、用户满意度

请确保报告专业、详实、可操作。`;

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { success: false, error: "缺少聊天消息数据" },
        { status: 400 }
      );
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    const baseURL = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "未配置 DEEPSEEK_API_KEY" },
        { status: 500 }
      );
    }

    const client = new OpenAI({ apiKey, baseURL });

    // 格式化聊天记录
    const chatLog = messages
      .map(
        (m: any) => `[${m.timestamp}] ${m.user}: ${m.content}`
      )
      .join("\n");

    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `以下是需要分析的社群聊天记录（共${messages.length}条消息）：\n\n${chatLog}`,
        },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const report = completion.choices[0]?.message?.content || "生成报告失败";

    return NextResponse.json({
      success: true,
      report,
      analyzedAt: new Date().toISOString(),
      messageCount: messages.length,
    });
  } catch (error: any) {
    console.error("Analyze error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "分析失败" },
      { status: 500 }
    );
  }
}
