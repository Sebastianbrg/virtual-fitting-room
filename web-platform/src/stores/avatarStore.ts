import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AvatarData, BodyMeasurements, ViewerSettings } from '@types/index';

interface AvatarState {
  currentAvatar: AvatarData | null;
  measurements: BodyMeasurements | null;
  viewerSettings: ViewerSettings;
  isLoading: boolean;
  error: string | null;
  
  setAvatar: (avatar: AvatarData) => void;
  updateMeasurements: (measurements: Partial<BodyMeasurements>) => void;
  updateViewerSettings: (settings: Partial<ViewerSettings>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearAvatar: () => void;
  generateAvatarFromMeasurements: (measurements: BodyMeasurements) => Promise<void>;
}

const defaultViewerSettings: ViewerSettings = {
  showMeasurements: false,
  showWireframe: false,
  enablePhysics: true,
  lightingPreset: 'studio',
  backgroundType: 'solid',
};

export const useAvatarStore = create<AvatarState>()(
  persist(
    (set, get) => ({
      currentAvatar: null,
      measurements: null,
      viewerSettings: defaultViewerSettings,
      isLoading: false,
      error: null,

      setAvatar: (avatar: AvatarData) => {
        set({
          currentAvatar: avatar,
          measurements: avatar.measurements,
          error: null,
        });
      },

      updateMeasurements: (newMeasurements: Partial<BodyMeasurements>) => {
        const current = get().measurements;
        if (!current) return;

        const updated: BodyMeasurements = {
          ...current,
          ...newMeasurements,
        };

        set({
          measurements: updated,
          currentAvatar: get().currentAvatar
            ? { ...get().currentAvatar!, measurements: updated }
            : null,
        });
      },

      updateViewerSettings: (newSettings: Partial<ViewerSettings>) => {
        set({
          viewerSettings: {
            ...get().viewerSettings,
            ...newSettings,
          },
        });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setError: (error: string | null) => {
        set({ error });
      },

      clearAvatar: () => {
        set({
          currentAvatar: null,
          measurements: null,
          error: null,
        });
      },

      generateAvatarFromMeasurements: async (measurements: BodyMeasurements) => {
        set({ isLoading: true, error: null });

        try {
          const avatarData: AvatarData = {
            id: crypto.randomUUID(),
            measurements,
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
          };

          set({
            currentAvatar: avatarData,
            measurements,
            isLoading: false,
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to generate avatar',
            isLoading: false,
          });
        }
      },
    }),
    {
      name: 'avatar-storage',
      partialize: (state) => ({
        currentAvatar: state.currentAvatar,
        measurements: state.measurements,
        viewerSettings: state.viewerSettings,
      }),
    }
  )
);