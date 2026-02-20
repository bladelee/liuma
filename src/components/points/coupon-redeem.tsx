"use client";

import { useState } from "react";
import { useRedeemCoupon } from "@/hooks/queries/use-redeem-coupon";
import { Button } from "ui/button";
import { Input } from "ui/input";
import { toast } from "sonner";

export function CouponRedeem() {
  const [couponCode, setCouponCode] = useState("");
  const { redeemCoupon, isRedeeming } = useRedeemCoupon();

  const handleSubmit = async () => {
    if (!couponCode.trim()) {
      toast.error("请输入券码");
      return;
    }

    await redeemCoupon(couponCode.trim());
    setCouponCode("");
  };

  return (
    <div className="rounded-lg border p-4">
      <h3 className="text-lg font-semibold mb-4">券码充值</h3>
      <div className="space-y-2">
        <Input
          placeholder="请输入16位充值券码"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value)}
          disabled={isRedeeming}
          maxLength={32}
        />
        <Button
          onClick={handleSubmit}
          disabled={isRedeeming || !couponCode.trim()}
          className="w-full"
        >
          {isRedeeming ? "充值中..." : "立即充值"}
        </Button>
      </div>
    </div>
  );
}
