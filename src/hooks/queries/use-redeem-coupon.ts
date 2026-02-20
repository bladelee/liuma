"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { handleErrorWithToast } from "ui/shared-toast";
import { safe } from "ts-safe";
import z from "zod";
import { toast } from "sonner";

export function useRedeemCoupon() {
  const [isRedeeming, setIsRedeeming] = useState(false);
  const { mutate } = useSWRConfig();

  const redeemCoupon = async (couponCode: string) => {
    setIsRedeeming(true);
    return safe(() => z.string().min(1).parse(couponCode))
      .map((code) =>
        fetch("/api/coupon/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ couponCode: code }),
        }),
      )
      .map(async (res) => {
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || "兑换失败");
        }
        return res.json();
      })
      .ifOk((result) => {
        // 刷新余额
        mutate("/api/points/balance");
        toast.success(`充值成功！获得 ${result.pointAmount} 点`);
        return { success: true };
      })
      .ifFail(handleErrorWithToast)
      .watch(() => setIsRedeeming(false));
  };

  return { redeemCoupon, isRedeeming };
}
