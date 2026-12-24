import { useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { EMPTY_PLAN, decodePlan, encodePlan, isEmpty, isSamePlan, type Plan } from './plan';

const SAVED_PLAN_KEY = 'sz-priorities-plan';

function readSaved(): Plan | null {
  try {
    return decodePlan(localStorage.getItem(SAVED_PLAN_KEY) ?? '');
  } catch {
    return null; // Storage can be blocked: the visit starts empty.
  }
}

function save(plan: Plan): void {
  try {
    if (isEmpty(plan) && !plan.governorate) localStorage.removeItem(SAVED_PLAN_KEY);
    else localStorage.setItem(SAVED_PLAN_KEY, encodePlan(plan));
  } catch {
    // Storage can be blocked: the plan lasts for this visit.
  }
}

function planIn(url: string): Plan | null {
  const plan = decodePlan(new URLSearchParams(url.split('?')[1]).get('state') ?? '');
  return plan && !isEmpty(plan) ? plan : null;
}

interface PlanState {
  /** The visitor's own plan, kept on this device. */
  plan: Plan;
  /** The plan in the link they opened, if there is one and it is not their own. */
  shared: Plan | null;
  /** True until they start their own over a shared one. */
  viewingShared: boolean;
  canRestore: boolean;
  change: (next: (plan: Plan) => Plan) => void;
  /** Not a change to the points: what was cleared can still be brought back. */
  setGovernorate: (governorate: string | undefined) => void;
  reset: () => void;
  restore: () => void;
  startOwn: () => void;
}

/** The visitor's plan beside the one in the link they opened. */
export function usePlan(): PlanState {
  const { url } = usePage();
  const [shared, setShared] = useState(() => planIn(url));
  const [viewingShared, setViewingShared] = useState(shared !== null);
  const [plan, setPlan] = useState(EMPTY_PLAN);
  const [cleared, setCleared] = useState<Plan | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    const saved = readSaved();
    if (!saved) return;
    setPlan(saved);
    // Their own link, on the device they made it on.
    if (shared && isSamePlan(saved, shared)) {
      setShared(null);
      setViewingShared(false);
    }
  }, [shared]);

  useEffect(() => {
    if (touched.current) save(plan);
  }, [plan]);

  const change = (next: (plan: Plan) => Plan) => {
    touched.current = true;
    setCleared(null);
    setPlan(next);
  };

  return {
    plan,
    shared,
    viewingShared,
    canRestore: cleared !== null,
    change,
    setGovernorate: (governorate) => {
      touched.current = true;
      setPlan((current) => ({ ...current, governorate }));
    },
    reset: () => {
      if (isEmpty(plan)) return;
      change(({ governorate }) => ({ ...EMPTY_PLAN, governorate }));
      setCleared(plan);
    },
    restore: () => {
      if (cleared) change(({ governorate }) => ({ ...cleared, governorate }));
    },
    startOwn: () => setViewingShared(false),
  };
}
