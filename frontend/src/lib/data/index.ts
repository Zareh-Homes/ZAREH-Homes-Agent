/**
 * The agent screens' data layer. Screens call useData(source => source.x())
 * and never know where data comes from. Today that's the mock; the real API
 * implements the same AgentDataSource later.
 */

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  Agent, BrokerageSettings, DealFile, DealFilter, DealSummary, NewDealInput, Task, Thread, TodayView,
} from "./types.ts";

export type * from "./types.ts";

export interface AgentDataSource {
  brokerage(): Promise<BrokerageSettings>;
  me(): Promise<Agent>;
  /** Other agents at my brokerage (for "both sides, two agents") */
  agents(): Promise<Agent[]>;
  today(): Promise<TodayView>;
  deals(filter: DealFilter): Promise<DealSummary[]>;
  deal(id: string): Promise<DealFile | null>;
  tasks(): Promise<Task[]>;
  setTaskDone(id: string, done: boolean): Promise<void>;
  threads(): Promise<Thread[]>;
  thread(id: string): Promise<Thread | null>;
  /** Internal message to the office. Never goes to a client. */
  sendToOffice(threadId: string, text: string): Promise<void>;
  createDeal(input: NewDealInput): Promise<{ id: string }>;
}

export const DataContext = createContext<AgentDataSource | null>(null);

export function useSource(): AgentDataSource {
  const source = useContext(DataContext);
  if (!source) throw new Error("No data source: wrap the screens in <DataContext.Provider>");
  return source;
}

export type Loadable<T> = { status: "loading" } | { status: "error"; error: string } | { status: "ready"; data: T };

/** Load once per `key`; `reload` runs it again. */
export function useData<T>(load: (s: AgentDataSource) => Promise<T>, key: string): Loadable<T> & { reload: () => void } {
  return useLoadable(useSource(), load, key);
}

/** The loading/error/ready state machine, shared by the agent and office data hooks. */
export function useLoadable<S, T>(source: S, load: (s: S) => Promise<T>, key: string): Loadable<T> & { reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ status: "loading" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    load(source).then(
      (data) => live && setState({ status: "ready", data }),
      (e: unknown) => live && setState({ status: "error", error: e instanceof Error ? e.message : String(e) }),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, key, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
