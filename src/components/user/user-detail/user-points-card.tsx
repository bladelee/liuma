"use client";

import { Card, CardContent, CardHeader, CardTitle } from "ui/card";
import { PointsBalance } from "@/components/points/points-balance";
import { CouponRedeem } from "@/components/points/coupon-redeem";
import { Separator } from "ui/separator";

export function UserPointsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>点数管理</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <PointsBalance />
        <Separator />
        <CouponRedeem />
      </CardContent>
    </Card>
  );
}
