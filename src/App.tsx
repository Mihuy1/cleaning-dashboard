import { useState } from "react";
import { getScheduleCounts, getShiftsByStatus } from "./app/selectors";
import { useDashboardState } from "./app/useDashboardState";
import { DashboardHeader } from "./components/header/DashboardHeader";
import { ShiftQueue, type QueueTab } from "./components/queue/ShiftQueue";
import { Timeline } from "./components/timeline/Timeline";
import type { StorageLike } from "./data";

export interface AppProps {
  /** Storage backing persistence; defaults to `localStorage`. Injectable for tests. */
  storage?: StorageLike | null;
}

export function App({ storage }: AppProps) {
  const { state } = useDashboardState(storage);
  const [showDemoTip, setShowDemoTip] = useState(true);
  const [activeQueueTab, setActiveQueueTab] = useState<QueueTab>("unassigned");

  const counts = getScheduleCounts(state);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-[1560px] space-y-3 px-4 py-4 sm:px-6 lg:px-8">
        <DashboardHeader
          counts={counts}
          showDemoTip={showDemoTip}
          onDismissDemoTip={() => setShowDemoTip(false)}
        />
        <ShiftQueue
          activeTab={activeQueueTab}
          onTabChange={setActiveQueueTab}
          unassignedShifts={getShiftsByStatus(state, "unassigned")}
          cancelledShifts={getShiftsByStatus(state, "cancelled")}
        />
        <Timeline state={state} />
      </main>
    </div>
  );
}

export default App;
