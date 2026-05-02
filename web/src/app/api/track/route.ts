import { NextRequest, NextResponse } from 'next/server';

/**
 * 埋点数据接收 API
 *
 * 面试要点：
 * 1. 批量接收：一次请求处理多条事件，减少网络开销
 * 2. 数据校验：验证事件格式和必填字段
 * 3. 异步写入：接收后立即返回，异步写入存储
 * 4. 实际生产中会写入 Kafka/ClickHouse 等
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { events } = body;

    if (!Array.isArray(events) || events.length === 0) {
      return NextResponse.json({ error: 'Invalid events' }, { status: 400 });
    }

    // 数据校验
    const validEvents = events.filter(
      (e: any) => e.event && e.timestamp && e.sessionId
    );

    // 实际生产中这里会：
    // 1. 写入消息队列（Kafka）
    // 2. 实时计算（Flink/Spark Streaming）
    // 3. 存储到 ClickHouse/BigQuery
    // 4. 更新实时看板

    console.log(`[Track API] Received ${validEvents.length} events`);

    return NextResponse.json({
      success: true,
      received: validEvents.length,
    });
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
