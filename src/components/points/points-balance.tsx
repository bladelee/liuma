"use client";

import { usePoints } from "@/hooks/queries/use-points";
import { Button } from "ui/button";
import { RefreshCw } from "lucide-react";

export function PointsBalance() {
  const { balance, isLoading, mutate } = usePoints();

  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">我的点数</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => mutate()}
          disabled={isLoading}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <div className="text-2xl font-bold text-center">{balance.total} 点</div>
        <div className="flex justify-between text-sm">
          <span>试用点数</span>
          <span className="font-medium">{balance.FREE} 点</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>充值点数</span>
          <span className="font-medium">{balance.PURCHASED_ADDON} 点</span>
        </div>
      </div>
    </div>
  );
}
