import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchMemories } from '../api/memories';
import type { FilterKind, Memory, MemoryStats } from '../types/memory';

interface MemoriesState {
  items: Memory[];
  stats: MemoryStats | null;
  nextCursor: string | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
}

const INITIAL_STATE: MemoriesState = {
  items: [],
  stats: null,
  nextCursor: null,
  isLoading: true,
  isLoadingMore: false,
  error: null,
};

/**
 * 留念流：首屏加载 + 游标分页 + 发布后立即插入。
 * 切换筛选条件时会丢弃上一次请求的结果，避免旧数据闪现。
 */
export function useMemories(kind: FilterKind) {
  const [state, setState] = useState<MemoriesState>(INITIAL_STATE);
  const [reloadToken, setReloadToken] = useState(0);
  const requestToken = useRef(0);
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  }, [state]);

  useEffect(() => {
    const token = requestToken.current + 1;
    requestToken.current = token;
    const controller = new AbortController();

    setState({ ...INITIAL_STATE, stats: latest.current.stats });

    fetchMemories({ kind, signal: controller.signal })
      .then((page) => {
        if (requestToken.current !== token) {
          return;
        }
        setState({
          items: page.items,
          stats: page.stats,
          nextCursor: page.nextCursor,
          isLoading: false,
          isLoadingMore: false,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || requestToken.current !== token) {
          return;
        }
        setState((previous) => ({
          ...previous,
          isLoading: false,
          isLoadingMore: false,
          error: error instanceof Error ? error.message : '加载失败',
        }));
      });

    return () => controller.abort();
  }, [kind, reloadToken]);

  const loadMore = useCallback(async () => {
    const { nextCursor, isLoadingMore } = latest.current;
    if (!nextCursor || isLoadingMore) {
      return;
    }
    const token = requestToken.current;
    setState((previous) => ({ ...previous, isLoadingMore: true }));

    try {
      const page = await fetchMemories({ kind, cursor: nextCursor });
      if (requestToken.current !== token) {
        return;
      }
      setState((previous) => ({
        ...previous,
        items: [...previous.items, ...page.items],
        stats: page.stats,
        nextCursor: page.nextCursor,
        isLoadingMore: false,
      }));
    } catch (error) {
      if (requestToken.current !== token) {
        return;
      }
      setState((previous) => ({
        ...previous,
        isLoadingMore: false,
        error: error instanceof Error ? error.message : '加载失败',
      }));
    }
  }, [kind]);

  /** 发布成功后插到最前面，并更新统计。 */
  const prepend = useCallback((memory: Memory) => {
    setState((previous) => ({
      ...previous,
      items: [memory, ...previous.items.filter((item) => item.id !== memory.id)],
      stats: previous.stats
        ? {
            total: previous.stats.total + 1,
            notes: previous.stats.notes + (memory.kind === 'note' ? 1 : 0),
            photoSets: previous.stats.photoSets + (memory.kind === 'photos' ? 1 : 0),
            books: previous.stats.books + (memory.kind === 'book' ? 1 : 0),
          }
        : null,
    }));
  }, []);

  return {
    ...state,
    hasMore: state.nextCursor !== null,
    loadMore,
    prepend,
    reload: useCallback(() => setReloadToken((token) => token + 1), []),
  };
}
