/**
 * 移动端用户指令编辑页面
 * 从 web 端复用逻辑，简化UI
 */

"use client";

import { ArrowLeft, Save, Loader } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useObjectState } from "@/hooks/use-object-state";
import { UserPreferences } from "app-types/user";
import { fetcher } from "@/lib/utils";
import useSWR from "swr";
import { safe } from "ts-safe";

const EXAMPLE_PLACEHOLDERS = {
  professions: [
    "软件工程师",
    "产品经理",
    "市场营销经理",
    "业务分析师",
    "销售经理",
  ],
  responseStyles: [
    "保持简洁，切中要害",
    "学习新概念时，我发现类比特别有帮助",
    "在给出详细答案前先问澄清问题",
    "记住我主要用 Python 编程（不是编程初学者）",
  ],
};

export default function MobileUserInstructionsPage() {
  const t = useTranslations();
  const [preferences, setPreferences] = useObjectState<UserPreferences>({
    displayName: "",
    responseStyleExample: "",
    profession: "",
    botName: "",
  });

  const {
    data,
    mutate: fetchPreferences,
    isLoading,
    isValidating,
  } = useSWR<UserPreferences>("/api/user/preferences", fetcher, {
    fallback: {},
    dedupingInterval: 0,
    onSuccess: (data) => {
      setPreferences(data);
    },
  });

  const [isSaving, setIsSaving] = useState(false);

  const savePreferences = async () => {
    safe(() => setIsSaving(true))
      .ifOk(() =>
        fetch("/api/user/preferences", {
          method: "PUT",
          body: JSON.stringify(preferences),
        }),
      )
      .ifOk(() => fetchPreferences())
      .watch((result) => {
        if (result.isOk) toast.success("设置已保存");
        else toast.error("保存失败，请重试");
      })
      .watch(() => setIsSaving(false));
  };

  const isDiff =
    (data?.displayName || "") !== (preferences.displayName || "") ||
    (data?.profession || "") !== (preferences.profession || "") ||
    (data?.responseStyleExample || "") !==
      (preferences.responseStyleExample || "") ||
    (data?.botName || "") !== (preferences.botName || "");

  return (
    <div className="mobile-instructions h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center px-4 gap-3">
          <Link href="/mobile/settings">
            <Button variant="ghost" size="icon" className="shrink-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold flex-1">用户指令</h1>
          {isDiff && !isValidating && (
            <Button
              size="sm"
              onClick={savePreferences}
              disabled={isSaving || isLoading}
            >
              {isSaving ? (
                <>
                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  保存
                </>
              )}
            </Button>
          )}
        </div>
      </header>

      {/* 内容区域 */}
      <div className="p-4 space-y-6 overflow-y-auto">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            自定义AI助手如何响应你的需求，以获得更个性化的体验。
          </p>
        </div>

        {/* 如何称呼你 */}
        <div className="space-y-2">
          <Label>如何称呼你</Label>
          {isLoading ? (
            <div className="h-9 bg-muted animate-pulse rounded" />
          ) : (
            <Input
              placeholder="你的名字"
              value={preferences.displayName}
              onChange={(e) => {
                setPreferences({ displayName: e.target.value });
              }}
            />
          )}
          <p className="text-xs text-muted-foreground">
            AI助手会用这个名字称呼你
          </p>
        </div>

        {/* 助手名称 */}
        <div className="space-y-2">
          <Label>助手名称</Label>
          {isLoading ? (
            <div className="h-9 bg-muted animate-pulse rounded" />
          ) : (
            <Input
              placeholder="AI助手"
              value={preferences.botName}
              onChange={(e) => {
                setPreferences({ botName: e.target.value });
              }}
            />
          )}
          <p className="text-xs text-muted-foreground">
            给AI起一个你喜欢的名字
          </p>
        </div>

        {/* 职业描述 */}
        <div className="space-y-2">
          <Label>你的职业</Label>
          {isLoading ? (
            <div className="h-9 bg-muted animate-pulse rounded" />
          ) : (
            <Input
              placeholder="软件工程师"
              value={preferences.profession}
              onChange={(e) => {
                setPreferences({ profession: e.target.value });
              }}
            />
          )}
          <p className="text-xs text-muted-foreground">
            这有助于AI更好地理解你的背景
          </p>
        </div>

        {/* 回复风格偏好 */}
        <div className="space-y-2">
          <Label>回复风格偏好</Label>
          {isLoading ? (
            <div className="h-60 bg-muted animate-pulse rounded" />
          ) : (
            <Textarea
              className="min-h-60 resize-none"
              placeholder={
                preferences.responseStyleExample
                  ? ""
                  : "例如：保持简洁，切中要害。学习新概念时多用类比。"
              }
              value={preferences.responseStyleExample}
              onChange={(e) => {
                setPreferences({ responseStyleExample: e.target.value });
              }}
            />
          )}
          <p className="text-xs text-muted-foreground">
            告诉AI你希望它如何回答你的问题
          </p>
        </div>

        {/* 示例提示 */}
        <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
          <p className="text-xs font-medium text-muted-foreground">
            💡 示例参考
          </p>
          <div className="space-y-2 text-xs text-muted-foreground">
            <p>• 职业示例：{EXAMPLE_PLACEHOLDERS.professions.slice(0, 3).join("、")}</p>
            <p>• 风格示例：{EXAMPLE_PLACEHOLDERS.responseStyles[0]}</p>
          </div>
        </div>

        {/* 底部间距 */}
        <div className="h-20" />
      </div>
    </div>
  );
}
