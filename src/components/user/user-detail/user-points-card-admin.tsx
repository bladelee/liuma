"use client";

import { Card, CardContent, CardHeader, CardTitle } from "ui/card";
import { useMemo } from "react";
import { fetcher } from "lib/utils";
import useSWR from "swr";

interface UserPointsCardAdminProps {
  userId: string;
}

export function UserPointsCardAdmin({ userId }: UserPointsCardAdminProps) {
  // 获取指定用户的点数余额
  const { data: balance, isLoading } = useSWR<{
    FREE: number;
    PURCHASED_ADDON: number;
    total: number;
    totalDeducted: number;
  }>(`/api/admin/users/${userId}/points`, fetcher, {
    revalidateOnFocus: false,
  });

  const displayBalance = useMemo(() => {
    if (isLoading)
      return {
        FREE: 0,
        PURCHASED_ADDON: 0,
        total: 0,
        totalDeducted: 0,
      };
    return (
      balance || { FREE: 0, PURCHASED_ADDON: 0, total: 0, totalDeducted: 0 }
    );
  }, [balance, isLoading]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>用户点数</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="text-2xl font-bold text-center">
            {isLoading ? "加载中..." : `${displayBalance.total} 点`}
          </div>
          <div className="flex justify-between text-sm">
            <span>试用点数</span>
            <span className="font-medium">
              {isLoading ? "-" : `${displayBalance.FREE} 点`}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span>充值点数</span>
            <span className="font-medium">
              {isLoading ? "-" : `${displayBalance.PURCHASED_ADDON} 点`}
            </span>
          </div>
          <div className="pt-2 mt-2 border-t">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">历史总消耗</span>
              <span className="font-medium text-muted-foreground">
                {isLoading ? "-" : `${displayBalance.totalDeducted} 点`}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
