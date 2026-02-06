/**
 * 移动端新对话页面
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MobileHeader } from '@/components/layouts/mobile-header';
import { MobileChatInput } from '@/components/chat/mobile-chat-input';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Bot } from 'lucide-react';

export default function MobileNewChatPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async (message: string) => {
    setIsLoading(true);

    // TODO: 创建新会话并发送消息
    console.log('发送消息:', message);

    // 模拟 API 调用
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 跳转到聊天详情页
    // router.push(`/mobile/chat/${threadId}`);

    setIsLoading(false);
  };

  return (
    <div className="mobile-new-chat h-full flex flex-col">
      <MobileHeader
        title="新对话"
        showBack
        backUrl="/mobile/chat"
      />

      {/* Agent 选择器 */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-6">
          <h2 className="text-sm font-medium text-muted-foreground mb-3">
            选择助手
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'default', name: '默认助手', description: '通用 AI 助手' },
              { id: 'writer', name: '写作助手', description: '文案写作专家' },
              { id: 'coder', name: '编程助手', description: '代码开发助手' },
            ].map((agent) => (
              <button
                key={agent.id}
                className="flex flex-col items-start p-3 rounded-lg border bg-card hover:bg-accent transition-colors text-left"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Bot className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">{agent.name}</span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {agent.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* 常用问题 */}
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">
            常用问题
          </h2>
          <div className="space-y-2">
            {[
              '帮我写一篇产品介绍',
              '解释一下什么是机器学习',
              '如何优化 React 性能？',
            ].map((question) => (
              <button
                key={question}
                className="w-full text-left p-3 rounded-lg border bg-card hover:bg-accent transition-colors"
                onClick={() => handleSend(question)}
              >
                <span className="text-sm">{question}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 聊天输入框 */}
      <MobileChatInput
        onSend={handleSend}
        isLoading={isLoading}
        placeholder="开始新对话..."
      />
    </div>
  );
}
