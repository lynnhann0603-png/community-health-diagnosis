import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "public", "mock_chat_data.json");
    const raw = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(raw);

    // 统计各类型消息数量
    const stats: Record<string, number> = {};
    for (const msg of data) {
      stats[msg.type] = (stats[msg.type] || 0) + 1;
    }

    return NextResponse.json({
      success: true,
      total: data.length,
      stats,
      messages: data,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
