import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BENCH_YAW,
  CAMPFIRE_SEATS,
  COLORS,
  HUG_MAX_DISTANCE,
  SCENE_LANDMARKS,
  isHugPathBlocked,
} from '@our-little-christmas/shared';
import { IslandScene } from '@/world';
import { useControls } from '@/interactions';
import { MusicPlayer } from '@/components/MusicPlayer';
import {
  connectGameSocket,
  disconnectGameSocket,
  getGameSocket,
  getStoredToken,
  logoutSession,
  restoreSession,
  setStoredToken,
} from '@/services';
import { useGameStore } from '@/store';

export default function GameScreen() {
  const router = useRouter();
  const session = useGameStore((s) => s.session);
  const connectionStatus = useGameStore((s) => s.connectionStatus);
  const players = useGameStore((s) => s.players);
  const hug = useGameStore((s) => s.hug);
  const notice = useGameStore((s) => s.notice);

  const setSession = useGameStore((s) => s.setSession);
  const setConnectionStatus = useGameStore((s) => s.setConnectionStatus);
  const applySnapshot = useGameStore((s) => s.applySnapshot);
  const setNotice = useGameStore((s) => s.setNotice);
  const addChatMessage = useGameStore((s) => s.addChatMessage);
  const setSantaMessage = useGameStore((s) => s.setSantaMessage);
  const setSnowmanMessage = useGameStore((s) => s.setSnowmanMessage);
  const sittingSeat = useGameStore((s) => s.sittingSeat);
  const setSittingSeat = useGameStore((s) => s.setSittingSeat);
  const reset = useGameStore((s) => s.reset);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [magicTreeOpen, setMagicTreeOpen] = useState(false);
  const chatInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!magicTreeOpen || typeof window === 'undefined') return;
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'magic-christmas:close') {
        setMagicTreeOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        setMagicTreeOpen(false);
      }
    };
    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [magicTreeOpen]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      let currentSession = session;
      if (!currentSession) {
        const token = getStoredToken();
        if (!token) {
          router.replace('/');
          return;
        }
        try {
          const res = await restoreSession(token);
          if (!res.ok) {
            setStoredToken(null);
            router.replace('/');
            return;
          }
          currentSession = res.session;
          if (active) setSession(res.session);
        } catch {
          router.replace('/');
          return;
        }
      }

      if (!active || !currentSession) return;
      setConnectionStatus('connecting');
      const socket = connectGameSocket(currentSession.token);

      socket.on('connect', () => setConnectionStatus('connected'));
      socket.on('disconnect', () => setConnectionStatus('disconnected'));
      socket.on('connect_error', () => setConnectionStatus('error'));
      socket.on('room:snapshot', (snapshot) => applySnapshot(snapshot));
      socket.on('room:state', (snapshot) => applySnapshot(snapshot));
      socket.on('player:joined', ({ displayName }) => setNotice(`${displayName} đã bước vào làng.`));
      socket.on('player:left', ({ displayName }) => setNotice(`${displayName} vừa rời khỏi làng.`));
      socket.on('hug:blocked', ({ message }) => setNotice(message));
      socket.on('chat:message', (msg) => addChatMessage(msg));
      socket.on('session:revoked', () => {
        setStoredToken(null);
        reset();
        router.replace('/');
      });
    };

    void init();

    return () => {
      active = false;
      disconnectGameSocket();
    };
  }, [addChatMessage, applySnapshot, reset, router, session, setConnectionStatus, setNotice, setSession]);

  const handleMoveInput = useCallback(
    (input: { x: number; z: number }) => {
      if ((input.x !== 0 || input.z !== 0) && useGameStore.getState().sittingSeat) {
        setSittingSeat(null);
      }
      const socket = getGameSocket();
      if (socket?.connected) socket.emit('player:input', input);
    },
    [setSittingSeat],
  );

  const SNOWMAN_LINES = useMemo(
    () => [
      'Brr! Ấm áp quá khi hai bạn ở bên nhau!',
      'Merry Christmas! Cho mình xin một chiếc khăn quàng nhé 🧣',
      'Tuyết rơi đẹp quá, lại gần lửa trại sưởi ấm đi nào!',
      'Chúc Híu và Bé một mùa Giáng Sinh thật ngọt ngào ⛄',
    ],
    [],
  );

  const findNearbySeat = useCallback((pos: { x: number; z: number }) => {
    const benchDist = Math.hypot(pos.x - SCENE_LANDMARKS.bench.x, pos.z - SCENE_LANDMARKS.bench.z);
    if (benchDist <= 2.2) {
      return {
        x: SCENE_LANDMARKS.bench.x,
        y: 0.28,
        z: SCENE_LANDMARKS.bench.z + 0.08,
        rotationY: BENCH_YAW,
        label: 'ghế dài',
      };
    }

    for (const seat of CAMPFIRE_SEATS) {
      if (Math.hypot(pos.x - seat.x, pos.z - seat.z) <= 1.35) {
        return {
          x: seat.x,
          y: 0.18,
          z: seat.z,
          rotationY: seat.yaw,
          label: 'ghế gỗ cạnh lửa trại',
        };
      }
    }
    return null;
  }, []);

  const nearbyPrompt = useMemo(() => {
    if (connectionStatus !== 'connected') return null;
    if (hug.active) return '[E / Esc] Thôi ôm';
    if (sittingSeat) return `[E / Esc] Đứng dậy khỏi ${sittingSeat.label}`;

    const hiu = players.hiu;
    const be = players.be;
    if (
      hiu?.online &&
      be?.online &&
      Math.hypot(hiu.position.x - be.position.x, hiu.position.z - be.position.z) <= HUG_MAX_DISTANCE &&
      !isHugPathBlocked(hiu.position, be.position)
    ) {
      return '[E] Ôm';
    }

    const me = session?.characterId ? players[session.characterId] : null;
    if (!me?.online) return null;

    if (Math.hypot(me.position.x - SCENE_LANDMARKS.tree.x, me.position.z - SCENE_LANDMARKS.tree.z) <= 4.6) {
      return '[E] Mở Cây Thông Phép Thuật ✨';
    }
    if (Math.hypot(me.position.x - SCENE_LANDMARKS.santa.x, me.position.z - SCENE_LANDMARKS.santa.z) <= 3.6) {
      return '[E] Nói chuyện với Ông già Noel';
    }
    if (Math.hypot(me.position.x - SCENE_LANDMARKS.snowman.x, me.position.z - SCENE_LANDMARKS.snowman.z) <= 2.4) {
      return '[E] Nói chuyện với Người tuyết';
    }
    const seat = findNearbySeat(me.position);
    if (seat) {
      return `[E] Ngồi xuống ${seat.label}`;
    }
    return null;
  }, [connectionStatus, findNearbySeat, hug.active, players, session?.characterId, sittingSeat]);

  const handleHugToggle = useCallback(() => {
    const state = useGameStore.getState();
    const socket = getGameSocket();
    if (!socket?.connected) return;
    if (state.hug.active) {
      socket.emit('hug:end', 'player_toggle');
      return;
    }
    if (state.sittingSeat) {
      setSittingSeat(null);
      return;
    }

    const hiu = state.players.hiu;
    const be = state.players.be;
    const canHug = Boolean(
      hiu?.online &&
        be?.online &&
        Math.hypot(hiu.position.x - be.position.x, hiu.position.z - be.position.z) <= HUG_MAX_DISTANCE &&
        !isHugPathBlocked(hiu.position, be.position),
    );

    if (canHug) {
      socket.emit('hug:request');
      return;
    }

    const myId = state.session?.characterId;
    const me = myId ? state.players[myId] : null;
    if (me?.online) {
      if (Math.hypot(me.position.x - SCENE_LANDMARKS.tree.x, me.position.z - SCENE_LANDMARKS.tree.z) <= 4.6) {
        setMagicTreeOpen(true);
        return;
      }
      if (Math.hypot(me.position.x - SCENE_LANDMARKS.santa.x, me.position.z - SCENE_LANDMARKS.santa.z) <= 3.6) {
        setSantaMessage('Merry Christmas Minh Hieu and Ngoc Huyen, wish you all the best');
        return;
      }
      if (Math.hypot(me.position.x - SCENE_LANDMARKS.snowman.x, me.position.z - SCENE_LANDMARKS.snowman.z) <= 2.4) {
        const line = SNOWMAN_LINES[Math.floor(Math.random() * SNOWMAN_LINES.length)];
        setSnowmanMessage(line);
        return;
      }
      const seat = findNearbySeat(me.position);
      if (seat) {
        setSittingSeat(seat);
        return;
      }
    }

    socket.emit('hug:request');
  }, [SNOWMAN_LINES, findNearbySeat, setSantaMessage, setSittingSeat, setSnowmanMessage]);

  const handleCancel = useCallback(() => {
    if (magicTreeOpen) {
      setMagicTreeOpen(false);
      return;
    }
    if (useGameStore.getState().sittingSeat) {
      setSittingSeat(null);
      return;
    }
    const socket = getGameSocket();
    if (socket?.connected) socket.emit('interaction:cancel');
  }, [magicTreeOpen, setSittingSeat]);

  const handleChatOpen = useCallback(() => {
    setChatOpen(true);
    setTimeout(() => chatInputRef.current?.focus(), 0);
  }, []);

  const handleChatSend = useCallback(() => {
    const trimmed = chatText.trim();
    if (trimmed) {
      const socket = getGameSocket();
      if (socket?.connected) {
        socket.emit('chat:send', trimmed);
      }
    }
    setChatText('');
    setChatOpen(false);
    chatInputRef.current?.blur();
  }, [chatText]);

  const handleChatClose = useCallback(() => {
    setChatText('');
    setChatOpen(false);
    chatInputRef.current?.blur();
  }, []);

  useControls({
    enabled: Boolean(session && connectionStatus === 'connected'),
    onMoveInput: handleMoveInput,
    onHugToggle: handleHugToggle,
    onCancel: handleCancel,
    onChatOpen: handleChatOpen,
  });

  const canShowHugPrompt = useMemo(() => {
    if (connectionStatus !== 'connected') return false;
    if (hug.active) return true;
    const hiu = players.hiu;
    const be = players.be;
    if (!hiu?.online || !be?.online) return false;
    const dist = Math.hypot(hiu.position.x - be.position.x, hiu.position.z - be.position.z);
    return dist <= HUG_MAX_DISTANCE && !isHugPathBlocked(hiu.position, be.position);
  }, [connectionStatus, hug.active, players.be, players.hiu]);

  const handleLogout = async () => {
    const token = session?.token ?? getStoredToken();
    disconnectGameSocket();
    if (token) {
      await logoutSession(token).catch(() => undefined);
    }
    setStoredToken(null);
    reset();
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <IslandScene players={players} hug={hug} focusCharacterId={session?.characterId ?? null} />

      <View style={styles.topBar} pointerEvents="box-none">
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {session ? `Bạn đang là ${session.displayName}` : 'Đang tải...'}
          </Text>
          <Text style={styles.statusText}>
            {connectionStatus === 'connected' ? '● Online' : `○ ${connectionStatus}`}
          </Text>
        </View>

        <Pressable onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
      </View>

      {notice ? (
        <View style={styles.noticePill} pointerEvents="none">
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      {nearbyPrompt ? (
        <View style={styles.promptPill} pointerEvents="none">
          <Text style={styles.promptText}>{nearbyPrompt}</Text>
        </View>
      ) : null}

      <View style={styles.chatContainer} pointerEvents="box-none">
        {chatOpen ? (
          <View style={styles.chatInputWrap}>
            <TextInput
              ref={chatInputRef}
              value={chatText}
              onChangeText={setChatText}
              onSubmitEditing={handleChatSend}
              onKeyPress={(e) => {
                if (e.nativeEvent.key === 'Escape') {
                  handleChatClose();
                }
              }}
              onBlur={() => {
                if (!chatText.trim()) setChatOpen(false);
              }}
              placeholder="Nhập tin nhắn... (Enter gửi, Esc đóng)"
              placeholderTextColor="rgba(255, 255, 255, 0.55)"
              maxLength={200}
              style={styles.chatInput}
              returnKeyType="send"
              autoFocus
            />
          </View>
        ) : (
          <Pressable onPress={handleChatOpen} style={styles.chatHint}>
            <Text style={styles.chatHintText}>[T] Chat</Text>
          </Pressable>
        )}
      </View>
      <MusicPlayer />

      {magicTreeOpen ? (
        <View style={styles.magicOverlay}>
          <iframe
            src="/magic-christmas/index.html"
            title="Magic Christmas"
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
          <Pressable onPress={() => setMagicTreeOpen(false)} style={styles.magicCloseBtn}>
            <Text style={styles.magicCloseText}>✕ Đóng (Esc)</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.nightBlue,
  },
  topBar: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: 'rgba(22, 36, 62, 0.78)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 128, 0.3)',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  badgeText: {
    color: COLORS.snow,
    fontWeight: '600',
    fontSize: 14,
  },
  statusText: {
    color: COLORS.warmGold,
    fontSize: 12,
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: 'rgba(200, 62, 77, 0.88)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  logoutText: {
    color: COLORS.snow,
    fontWeight: '600',
    fontSize: 13,
  },
  noticePill: {
    position: 'absolute',
    top: 76,
    alignSelf: 'center',
    backgroundColor: 'rgba(22, 36, 62, 0.85)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  noticeText: {
    color: COLORS.snow,
    fontSize: 13,
  },
  promptPill: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    backgroundColor: 'rgba(22, 36, 62, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.heartPink,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  promptText: {
    color: COLORS.heartPink,
    fontWeight: '700',
    fontSize: 15,
  },
  chatContainer: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    maxWidth: 340,
    width: '80%',
  },
  chatInputWrap: {
    backgroundColor: 'rgba(22, 36, 62, 0.92)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmGold,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chatInput: {
    color: COLORS.snow,
    fontSize: 14,
    padding: 0,
  },
  chatHint: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(22, 36, 62, 0.72)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 128, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chatHintText: {
    color: COLORS.warmGold,
    fontSize: 13,
    fontWeight: '600',
  },
  magicOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#05070e',
    zIndex: 999,
  },
  magicCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(200, 62, 77, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.warmGold,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  magicCloseText: {
    color: COLORS.snow,
    fontWeight: '700',
    fontSize: 13,
  },
});
