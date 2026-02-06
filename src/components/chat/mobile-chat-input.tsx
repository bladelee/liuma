/**
 * 移动端聊天输入组件
 * 从 LobeChat 借鉴：移动端优化的聊天输入框
 *
 * 功能：
 * - 支持多行输入
 * - 附件上传
 * - 语音输入（预留）
 * - 发送按钮
 */

'use client';

import { useState } from 'react';
import { Send, Paperclip, Mic, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface MobileChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function MobileChatInput({
  onSend,
  isLoading = false,
  placeholder = '输入消息...',
}: MobileChatInputProps) {
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    if (message.trim() && !isLoading) {
      onSend(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // 移动端：Enter 发送，Shift+Enter 换行
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="mobile-chat-input fixed bottom-16 left-0 right-0 z-40 bg-background border-t p-2">
      <div className="flex items-end gap-2">
        {/* 附件按钮 */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 h-10 w-10"
        >
          <Paperclip className="h-5 w-5" />
        </Button>

        {/* 输入框 */}
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-h-[40px] max-h-32 resize-none"
          rows={1}
          disabled={isLoading}
        />

        {/* 清空按钮（有内容时显示） */}
        {message.trim() && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10"
            onClick={() => setMessage('')}
          >
            <X className="h-4 w-4" />
          </Button>
        )}

        {/* 语音按钮（无内容时显示） */}
        {!message.trim() && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10"
          >
            <Mic className="h-5 w-5" />
          </Button>
        )}

        {/* 发送按钮 */}
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={!message.trim() || isLoading}
          size="icon"
          className="shrink-0 h-10 w-10"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
