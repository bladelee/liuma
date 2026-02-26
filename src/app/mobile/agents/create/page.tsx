/**
 * 移动端创建 Agent 页面
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MobileHeader } from '@/components/layouts/mobile-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function MobileCreateAgentPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');

  const handleSubmit = async () => {
    // TODO: 创建 Agent
    console.log('创建 Agent:', { name, description, instructions });

    // 返回 Agent 列表
    router.push('/mobile/agents');
  };

  return (
    <div className="mobile-create-agent h-full overflow-y-auto">
      <MobileHeader
        title="创建助手"
        showBack
        backUrl="/mobile/agents"
        rightAction={
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!name.trim()}
          >
            创建
          </Button>
        }
      />

      <div className="p-4 space-y-6">
        {/* 基本信息 */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">名称 *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：写作助手"
              maxLength={50}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">描述</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="简单描述这个助手的功能"
              rows={3}
              maxLength={200}
            />
          </div>
        </div>

        {/* 系统提示词 */}
        <div className="space-y-2">
          <Label htmlFor="instructions">系统提示词</Label>
          <Textarea
            id="instructions"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="定义助手的行为和角色"
            rows={8}
            className="font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground">
            系统提示词将帮助 AI 助手理解其角色和行为方式
          </p>
        </div>

        {/* 高级设置（折叠） */}
        <details className="group">
          <summary className="cursor-pointer list-none">
            <Button variant="ghost" className="w-full justify-between">
              <span>高级设置</span>
              <span className="text-xs text-muted-foreground">
                可选
              </span>
            </Button>
          </summary>

          <div className="mt-4 space-y-4 pl-2 border-l-2 border-muted">
            <div className="space-y-2">
              <Label>温度 (Temperature)</Label>
              <Input
                type="number"
                min="0"
                max="1"
                step="0.1"
                defaultValue="0.7"
              />
              <p className="text-xs text-muted-foreground">
                控制输出的随机性，越高越随机
              </p>
            </div>

            <div className="space-y-2">
              <Label>最大令牌数 (Max Tokens)</Label>
              <Input
                type="number"
                min="100"
                max="4000"
                step="100"
                defaultValue="2000"
              />
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
