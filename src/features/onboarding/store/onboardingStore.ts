import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface OnboardingState {
  step: 1 | 2 | 3;
  completed: boolean;
  nextStep: () => void;
  complete: () => void;
  reset: () => void;
  setStep: (step: 1 | 2 | 3) => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      step: 1,
      completed: false,
      nextStep: () => set((state) => ({ step: Math.min(state.step + 1, 3) as 1 | 2 | 3 })),
      complete: () => set({ completed: true, step: 3 }),
      reset: () => set({ step: 1, completed: false }),
      setStep: (step: 1 | 2 | 3) => set({ step }),
    }),
    {
      name: 'onboarding-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ completed: state.completed }),
    }
  )
);
