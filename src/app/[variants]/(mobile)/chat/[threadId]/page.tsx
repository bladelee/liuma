/**
 * 移动端聊天详情页面
 * 复用现有的 ChatBot 组件，适配移动端
 *
 * 路由: /mobile/chat/[threadId]
 */

import ChatBot from "@/components/chat-bot";
import { generateUUID } from "lib/utils";
import { getSession } from "auth/server";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

interface MobileChatPageProps {
  params: Promise<{ threadId: string }>;
}

export default async function MobileChatPage(props: MobileChatPageProps) {
  const params = await props.params;
  const { threadId } = params;

  const session = await getSession();
  if (!session?.user.id) {
    redirect("/sign-in");
  }

  // 如果是新会话，生成新 ID
  const finalThreadId = threadId === "new" ? generateUUID() : threadId;

  // TODO: 从数据库加载现有会话的消息
  // const messages = await loadThreadMessages(finalThreadId);
  const initialMessages: any[] = [];

  return (
    <div className="mobile-chat-page h-full flex flex-col">
      {/* 复用 ChatBot 组件 - 它已经包含完整的聊天功能 */}
      <ChatBot
        initialMessages={initialMessages}
        threadId={finalThreadId}
        key={finalThreadId}
      />
    </div>
  );
}
