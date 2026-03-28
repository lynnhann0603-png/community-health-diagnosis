import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { content } = await request.json();

    if (!content || typeof content !== "string") {
      return NextResponse.json(
        { success: false, error: "缺少推送内容" },
        { status: 400 }
      );
    }

    const webhookUrl = process.env.WECOM_WEBHOOK_URL;
    if (!webhookUrl) {
      return NextResponse.json(
        { success: false, error: "未配置 WECOM_WEBHOOK_URL" },
        { status: 500 }
      );
    }

    // 企微 Webhook 单条消息最大 4096 字节，需截断
    const truncated =
      content.length > 3500
        ? content.slice(0, 3500) + "\n\n> ⚠️ 报告内容过长，已截断显示"
        : content;

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        msgtype: "markdown",
        markdown: {
          content: truncated,
        },
      }),
    });

    const result = await response.json();

    if (result.errcode !== 0) {
      return NextResponse.json(
        {
          success: false,
          error: `企微推送失败: ${result.errmsg}`,
          detail: result,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "推送成功",
      pushedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Push error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "推送失败" },
      { status: 500 }
    );
  }
}
