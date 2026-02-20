"use client";
import useSWR from "swr";
import { handleErrorWithToast } from "ui/shared-toast";
import { fetcher } from "lib/utils";
import { GroupTree } from "app-types/group";

export function useGroups() {
  const {
    data: groups = [],
    error,
    isLoading,
    mutate,
  } = useSWR<GroupTree[]>("/api/group", fetcher, {
    errorRetryCount: 0,
    revalidateOnFocus: false,
    fallbackData: [],
    onError: handleErrorWithToast,
  });

  return {
    groups,
    isLoading,
    error,
    mutate,
  };
}
