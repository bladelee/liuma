"use client";

import useSWR from "swr";
import { handleErrorWithToast } from "ui/shared-toast";
import { fetcher } from "lib/utils";

export interface PointsBalance {
  FREE: number;
  PURCHASED_ADDON: number;
  total: number;
  totalDeducted: number; // 历史总计消耗点数
}

export function usePoints() {
  const {
    data: balance,
    error,
    isLoading,
    mutate,
  } = useSWR<PointsBalance>("/api/points/balance", fetcher, {
    errorRetryCount: 0,
    revalidateOnFocus: false,
    onError: handleErrorWithToast,
  });

  return {
    balance: balance || {
      FREE: 0,
      PURCHASED_ADDON: 0,
      total: 0,
      totalDeducted: 0,
    },
    isLoading,
    error,
    mutate,
  };
}
