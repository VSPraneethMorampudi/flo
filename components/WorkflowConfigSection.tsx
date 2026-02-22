import React, { useState, useEffect } from 'react';
import { Status } from '../types';
import { ArrowRight, Save, RotateCcw } from 'lucide-react';

const STATUS_LIST = [Status.TODO, Status.IN_PROGRESS, Status.REVIEW, Status.DONE];
const STORAGE_KEY = 'flowqet_workflow_transitions';

export type WorkflowTransitions = Record<string, string[]>;

const defaultTransitions: WorkflowTransitions = {
  [Status.TODO]: [Status.IN_PROGRESS],
  [Status.IN_PROGRESS]: [Status.REVIEW, Status.TODO],
  [Status.REVIEW]: [Status.DONE, Status.IN_PROGRESS],
  [Status.DONE]: []
};

const loadTransitions = (): WorkflowTransitions => {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) return { ...defaultTransitions, ...JSON.parse(s) };
  } catch (_) {}
  return { ...defaultTransitions };
};

const saveTransitions = (t: WorkflowTransitions) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
};

interface WorkflowConfigSectionProps {
  onTransitionsChange?: (t: WorkflowTransitions) => void;
}

const WorkflowConfigSection: React.FC<WorkflowConfigSectionProps> = ({ onTransitionsChange }) => {
  const [transitions, setTransitions] = useState<WorkflowTransitions>(loadTransitions);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    onTransitionsChange?.(transitions);
  }, [transitions, onTransitionsChange]);

  const toggleTransition = (from: string, to: string) => {
    const next = transitions[from] || [];
    const has = next.includes(to);
    setTransitions(prev => ({
      ...prev,
      [from]: has ? next.filter(s => s !== to) : [...next, to]
    }));
  };

  const handleSave = () => {
    saveTransitions(transitions);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setTransitions({ ...defaultTransitions });
    saveTransitions(defaultTransitions);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Configure which status transitions are allowed. When a task is moved on the board, this can be used to validate or suggest next steps.
      </p>
      <div className="space-y-3">
        {STATUS_LIST.map(from => (
          <div key={from} className="flex flex-wrap items-center gap-2 p-3 bg-gray-50 rounded-xl">
            <span className="font-medium text-gray-900 min-w-[100px]">{from}</span>
            <ArrowRight size={16} className="text-gray-400" />
            <div className="flex flex-wrap gap-2">
              {STATUS_LIST.filter(s => s !== from).map(to => (
                <label key={to} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(transitions[from] || []).includes(to)}
                    onChange={() => toggleTransition(from, to)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-sm text-gray-700">{to}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700">
          <Save size={16} /> {saved ? 'Saved' : 'Save workflow'}
        </button>
        <button onClick={handleReset} className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50">
          <RotateCcw size={16} /> Reset to default
        </button>
      </div>
    </div>
  );
};

export default WorkflowConfigSection;
export { loadTransitions, defaultTransitions, STORAGE_KEY };
