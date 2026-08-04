import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

const useGame = create(
  subscribeWithSelector((set) => {
    return {
      // 63 blocks × 1.30 = 81.9; use 82 whole blocks for a 30% longer phase.
      blocksCount: 82,
      blockSeed: 0,
      runId: 0,
      lives: 3,
      defeated: false,
      progress: 0,
      trackLength: 102,

      playerName: "",

      startTime: 0,
      endTime: 0,

      // Phases
      phase: "home",

      launch: () => {
        set((state) => {
          if (state.phase === "home")
            return {
              phase: "playing",
              startTime: Date.now(),
              endTime: 0,
              lives: 3,
              defeated: false,
              progress: 0,
              blockSeed: Math.random(),
            };

          return {};
        });
      },

      start: () => {
        set((state) => {
          // console.log(state);
          if (state.phase === "ready")
            return { phase: "playing", startTime: Date.now(), endTime: 0, lives: 3, defeated: false, progress: 0 };

          return {};
        });
      },
      restart: () => {
        set((state) => {
          if (state.phase === "playing" || state.phase === "ended")
            return { phase: "home", blockSeed: Math.random() };

          return {};
        });
      },
      restartRun: () => {
        set((state) => ({
          phase: "playing",
          startTime: Date.now(),
          endTime: 0,
          blockSeed: Math.random(),
          runId: state.runId + 1,
          lives: 3,
          defeated: false,
          progress: 0,
        }));
      },
      pause: () => {
        set((state) => (state.phase === "playing" ? { phase: "paused" } : {}));
      },
      resume: () => {
        set((state) => (state.phase === "paused" ? { phase: "playing" } : {}));
      },
      hitPlayer: () => {
        set((state) => {
          if (state.phase !== "playing") return {};
          const lives = Math.max(0, state.lives - 1);
          if (lives > 0) return { lives };
          return { lives: 0, defeated: true, phase: "ended", endTime: Date.now() };
        });
      },
      setProgress: (progress) => set(() => ({ progress })),
      setTrackLength: (trackLength) => set(() => ({ trackLength })),
      setPlayerName: (name) => {
        set(() => ({ playerName: name }));
      },

      end: () => {
        set((state) => {
          if (state.phase === "playing")
            return { phase: "ended", endTime: Date.now(), progress: state.trackLength };

          return {};
        });
      },
    };
  }),
);

export default useGame;
