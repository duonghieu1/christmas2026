import { create } from 'zustand';
import type {
  CharacterId,
  ChatMessage,
  HugState,
  PlayerState,
  RoomSnapshot,
  SessionInfo,
} from '@our-little-christmas/shared';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface ChatBubble {
  message: string;
  expiresAt: number;
}

export interface SeatPose {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  label: string;
}

const MAX_CHAT_HISTORY = 30;
const BUBBLE_DURATION_MS = 6000;

interface GameStoreState {
  session: SessionInfo | null;
  connectionStatus: ConnectionStatus;
  players: Partial<Record<CharacterId, PlayerState>>;
  hug: HugState;
  notice: string | null;
  authError: string | null;
  chatMessages: ChatMessage[];
  chatBubbles: Partial<Record<CharacterId, ChatBubble>>;
  santaMessage: string | null;
  snowmanMessage: string | null;
  sittingSeat: SeatPose | null;

  setSession: (session: SessionInfo | null) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  applySnapshot: (snapshot: RoomSnapshot) => void;
  setNotice: (notice: string | null) => void;
  setAuthError: (error: string | null) => void;
  addChatMessage: (msg: ChatMessage) => void;
  clearExpiredBubble: (characterId: CharacterId) => void;
  setSantaMessage: (message: string | null) => void;
  setSnowmanMessage: (message: string | null) => void;
  setSittingSeat: (seat: SeatPose | null) => void;
  reset: () => void;
}

const EMPTY_HUG: HugState = {
  active: false,
  hugId: null,
  participants: [],
  startedAt: null,
  center: null,
};

export const useGameStore = create<GameStoreState>((set) => ({
  session: null,
  connectionStatus: 'disconnected',
  players: {},
  hug: EMPTY_HUG,
  notice: null,
  authError: null,
  chatMessages: [],
  chatBubbles: {},
  santaMessage: null,
  snowmanMessage: null,
  sittingSeat: null,

  setSession: (session) => set({ session }),
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  applySnapshot: (snapshot) =>
    set({
      players: snapshot.players,
      hug: snapshot.hug,
    }),
  setNotice: (notice) => set({ notice }),
  setAuthError: (authError) => set({ authError }),
  addChatMessage: (msg) =>
    set((state) => ({
      chatMessages: [...state.chatMessages.slice(-(MAX_CHAT_HISTORY - 1)), msg],
      chatBubbles: {
        ...state.chatBubbles,
        [msg.characterId]: {
          message: msg.message,
          expiresAt: Date.now() + BUBBLE_DURATION_MS,
        },
      },
    })),
  clearExpiredBubble: (characterId) =>
    set((state) => {
      const bubble = state.chatBubbles[characterId];
      if (!bubble || bubble.expiresAt > Date.now()) return state;
      const next = { ...state.chatBubbles };
      delete next[characterId];
      return { chatBubbles: next };
    }),
  setSantaMessage: (santaMessage) => set({ santaMessage }),
  setSnowmanMessage: (snowmanMessage) => set({ snowmanMessage }),
  setSittingSeat: (sittingSeat) => set({ sittingSeat }),
  reset: () =>
    set({
      session: null,
      connectionStatus: 'disconnected',
      players: {},
      hug: EMPTY_HUG,
      notice: null,
      authError: null,
      chatMessages: [],
      chatBubbles: {},
      santaMessage: null,
  snowmanMessage: null,
  sittingSeat: null,
    }),
}));
