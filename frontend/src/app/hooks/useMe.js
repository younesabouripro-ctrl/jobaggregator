"use client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { createApiClient } from "@/lib/api";

export function useMe() {
  const { getToken, isSignedIn } = useAuth();
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const api = createApiClient(getToken);
      const { data } = await api.get("/users/me");
      return data;
    },
    enabled: !!isSignedIn,
  });
}
