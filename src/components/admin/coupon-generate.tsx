"use client";

import { useState } from "react";
import { Button } from "ui/button";
import { Input } from "ui/input";
import { Label } from "ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "ui/card";
import { toast } from "sonner";
import { Copy, Check } from "lucide-react";
import { useCopy } from "@/hooks/use-copy";

export function CouponGenerate() {
  const [pointAmount, setPointAmount] = useState("");
  const [count, setCount] = useState("1");
  const [expiredDays, setExpiredDays] = useState("90");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  const { copy, copied } = useCopy();

  const handleGenerate = async () => {
    if (!pointAmount || Number(pointAmount) < 1) {
      toast.error("请输入有效的点数面额（≥1）");
      return;
    }
    if (Number(count) < 1 || Number(count) > 100) {
      toast.error("生成数量需在1-100之间");
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/admin/coupon/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pointAmount: Number(pointAmount),
          count: Number(count),
          expiredDays: Number(expiredDays) || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "生成券码失败");
      }

      const result = await response.json();
      setGeneratedCodes(result.codes);
      toast.success(`成功生成 ${result.count} 个券码`);
    } catch (error: any) {
      toast.error(error.message || "生成券码失败");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyAllCodes = () => {
    const codesText = generatedCodes.join("\n");
    copy(codesText);
    toast.success("已复制所有券码");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>生成充值券码</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pointAmount">券码面额（点数）</Label>
            <Input
              id="pointAmount"
              type="number"
              min="1"
              value={pointAmount}
              onChange={(e) => setPointAmount(e.target.value)}
              placeholder="例如：100"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="count">生成数量</Label>
            <Input
              id="count"
              type="number"
              min="1"
              max="100"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              placeholder="1-100"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expiredDays">有效期（天）</Label>
            <Input
              id="expiredDays"
              type="number"
              min="1"
              value={expiredDays}
              onChange={(e) => setExpiredDays(e.target.value)}
              placeholder="默认90天"
            />
          </div>
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || !pointAmount}
            className="w-full"
          >
            {isGenerating ? "生成中..." : "生成券码"}
          </Button>
        </CardContent>
      </Card>

      {generatedCodes.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>生成的券码 ({generatedCodes.length} 个)</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={copyAllCodes}
                className="gap-2"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    复制全部
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {generatedCodes.map((code, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 border rounded"
                >
                  <code className="font-mono text-sm">{code}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      copy(code);
                      toast.success("已复制券码");
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
