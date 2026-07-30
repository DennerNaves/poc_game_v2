import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

const useGame = create(
  subscribeWithSelector((set) => {
    return {
      blocksCount: 25,
      blockSeed: 0,

      playerName: "",

      startTime: 0,
      endTime: 0,

      // Phases
      phase: "home",

      launch: () => {
        set((state) => {
          if (state.phase === "home")
            return { phase: "playing", startTime: Date.now(), endTime: 0 };

          return {};
        });
      },

      start: () => {
        set((state) => {
          // console.log(state);
          if (state.phase === "ready")
            return { phase: "playing", startTime: Date.now(), endTime: 0 };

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
      setPlayerName: (name) => {
        set(() => ({ playerName: name }));
      },

      end: () => {
        set((state) => {
          if (state.phase === "playing")
            return { phase: "ended", endTime: Date.now() };

          return {};
        });
      },
    };
  }),
);

export default useGame;
