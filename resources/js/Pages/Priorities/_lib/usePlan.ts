import { useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { EMPTY_PLAN, decodePlan, encodePlan, isEmpty, type Plan } from './plan';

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
    if (isEmpty(plan)) localStorage.removeItem(SAVED_PLAN_KEY);
    else localStorage.setItem(SAVED_PLAN_KEY, encodePlan(plan));
  } catch {
    // Storage can be blocked: the plan lasts for this visit.
  }
}

interface PlanState {
  /** The visitor's own plan, kept on this device. */
  plan: Plan;
  /** The plan in the link they opened, if there is one. */
  shared: Plan | null;
  /** True until they start their own over a shared one. */
  viewingShared: boolean;
  canRestore: boolean;
  change: (next: (plan: Plan) => Plan) => void;
  reset: () => void;
  restore: () => void;
  startOwn: () => void;
}

export function usePlan(): PlanState {
  const { url } = usePage();
  const [shared] = useState(() => decodePlan(new URLSearchParams(url.split('?')[1]).get('state') ?? ''));
  const [viewingShared, setViewingShared] = useState(shared !== null);
  const [plan, setPlan] = useState(EMPTY_PLAN);
  const [cleared, setCleared] = useState<Plan | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    const saved = readSaved();
    if (saved) setPlan(saved);
  }, []);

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
    reset: () => {
      change(() => EMPTY_PLAN);
      setCleared(plan);
    },
    restore: () => {
      if (cleared) change(() => cleared);
    },
    startOwn: () => setViewingShared(false),
  };
}
