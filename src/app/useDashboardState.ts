import { useEffect, useState } from "react";
import {
  assignShift,
  cancelShift,
  createShift,
  loadState,
  markCleanerAbsent,
  markCleanerActive,
  resetState,
  saveState,
  unassignShift,
  type CreateShiftInput,
  type DashboardState,
  type StorageLike,
} from "../data";

export type MutationResult = { ok: true } | { ok: false; error: Error };

export interface DashboardActions {
  markCleanerAbsent: (cleanerId: string) => MutationResult;
  markCleanerActive: (cleanerId: string) => MutationResult;
  assignShift: (shiftId: string, cleanerId: string) => MutationResult;
  unassignShift: (shiftId: string) => MutationResult;
  cancelShift: (shiftId: string) => MutationResult;
  createShift: (input: CreateShiftInput) => MutationResult;
  resetDemo: () => void;
}

export interface DashboardStore {
  state: DashboardState;
  actions: DashboardActions;
}

/**
 * Single source of truth for the Daily Schedule. Hydrates from storage via
 * `loadState`, persists every change via `saveState`, and exposes the domain
 * transitions as actions that never throw (failures come back as a
 * `MutationResult`).
 *
 * `storage` is injectable for tests; `undefined` uses `localStorage`.
 */
export function useDashboardState(
  storage?: StorageLike | null,
): DashboardStore {
  const [state, setState] = useState<DashboardState>(() => loadState(storage));

  useEffect(() => {
    saveState(state, storage);
  }, [state, storage]);

  const apply = (
    transition: (current: DashboardState) => DashboardState,
  ): MutationResult => {
    try {
      setState(transition(state));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  };

  const actions: DashboardActions = {
    markCleanerAbsent: (cleanerId) =>
      apply((current) => markCleanerAbsent(current, cleanerId)),
    markCleanerActive: (cleanerId) =>
      apply((current) => markCleanerActive(current, cleanerId)),
    assignShift: (shiftId, cleanerId) =>
      apply((current) => assignShift(current, shiftId, cleanerId)),
    unassignShift: (shiftId) =>
      apply((current) => unassignShift(current, shiftId)),
    cancelShift: (shiftId) => apply((current) => cancelShift(current, shiftId)),
    createShift: (input) => apply((current) => createShift(current, input)),
    resetDemo: () => setState(resetState(storage)),
  };

  return { state, actions };
}
