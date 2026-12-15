"use client";

import { useCallback, useEffect, useState } from "react";
import type { Ga4Connection } from "../data/ga4.mock";

const storageKey = (projectId: string) => `geo-ga4-connection:${projectId}`;

function read(projectId: string): Ga4Connection | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey(projectId)) ?? "null");
    return value && typeof value.propertyId === "string" && typeof value.measurementId === "string" ? value : null;
  } catch {
    return null;
  }
}

/** 每个项目只连一个 GA4 媒体资源；连接状态存在浏览器本地。 */
export function useGa4Connection(projectId: string) {
  const [state, setState] = useState<{ projectId: string; connection: Ga4Connection | null } | null>(null);

  useEffect(() => {
    setState({ projectId, connection: read(projectId) });
  }, [projectId]);

  const save = useCallback(
    (connection: Ga4Connection | null) => {
      try {
        if (connection) window.localStorage.setItem(storageKey(projectId), JSON.stringify(connection));
        else window.localStorage.removeItem(storageKey(projectId));
      } catch {
        // 无法写入本地存储时只保留本次页面状态
      }
      setState({ projectId, connection });
    },
    [projectId]
  );

  const ready = state?.projectId === projectId;
  return { ready, connection: ready ? state.connection : null, save };
}
