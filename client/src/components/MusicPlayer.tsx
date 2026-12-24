import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@our-little-christmas/shared';

export interface MusicTrack {
  id: string;
  title: string;
  src: string;
}

/**
 * Thêm các file .mp3 vào thư mục `client/public/music/`
 * rồi khai báo đường dẫn `/music/<ten-file>.mp3` tại đây.
 */
export const DEFAULT_TRACKS: MusicTrack[] = [
  { id: '1', title: 'All I Want for Christmas Is You', src: '/music/All%20I%20Want%20for%20Christmas%20Is%20You.mp3' },
  { id: '2', title: 'Christmas Love', src: '/music/Christmas%20Love.mp3' },
  { id: '3', title: 'Christmas Tree - V', src: '/music/christmastree-V.mp3' },
  { id: '4', title: 'Jingle Bell - BTS', src: '/music/jinglebell-bts.mp3' },
  { id: '5', title: 'Santa Claus Is Comin', src: '/music/Santa%20Claus%20Is%20Comin.mp3' },
];

interface MusicPlayerProps {
  tracks?: MusicTrack[];
}

export function MusicPlayer({ tracks = DEFAULT_TRACKS }: MusicPlayerProps) {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);

  const currentTrack = tracks.length > 0 ? tracks[trackIndex % tracks.length] : null;

  const tryPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack || userPausedRef.current) return;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        // Browser autoplay policy blocked; wait for next user gesture.
        setIsPlaying(false);
      });
  }, [currentTrack]);

  // Create / update Audio element when track changes
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !currentTrack) return;

    const audio = new Audio(currentTrack.src);
    audio.loop = tracks.length === 1;
    audio.volume = 0.45;
    audioRef.current = audio;

    const handleEnded = () => {
      if (tracks.length > 1) {
        setTrackIndex((i) => (i + 1) % tracks.length);
      }
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    if (!userPausedRef.current) {
      tryPlay();
    }

    return () => {
      audio.pause();
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audioRef.current = null;
    };
  }, [currentTrack, tracks.length, tryPlay]);

  // Catch mouse move / user gestures to autoplay when allowed by browser
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !currentTrack) return;

    const onGesture = () => {
      if (userPausedRef.current) return;
      const audio = audioRef.current;
      if (audio && audio.paused) {
        tryPlay();
      }
    };

    window.addEventListener('mousemove', onGesture, { passive: true });
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    window.addEventListener('touchstart', onGesture, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onGesture);
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      window.removeEventListener('touchstart', onGesture);
    };
  }, [currentTrack, tryPlay]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      userPausedRef.current = false;
      tryPlay();
    } else {
      userPausedRef.current = true;
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handlePrev = () => {
    if (tracks.length <= 1) return;
    userPausedRef.current = false;
    setTrackIndex((i) => (i - 1 + tracks.length) % tracks.length);
  };

  const handleNext = () => {
    if (tracks.length <= 1) return;
    userPausedRef.current = false;
    setTrackIndex((i) => (i + 1) % tracks.length);
  };

  return (
    <View style={styles.container}>
      {tracks.length > 1 ? (
        <Pressable onPress={handlePrev} style={styles.iconBtn} hitSlop={6}>
          <Text style={styles.iconText}>⏮</Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={handleTogglePlay}
        style={[styles.playBtn, !currentTrack && styles.disabledBtn]}
        disabled={!currentTrack}
        hitSlop={6}
      >
        <Text style={styles.playText}>
          {!currentTrack ? '♪' : isPlaying ? '⏸' : '▶'}
        </Text>
      </Pressable>

      {tracks.length > 1 ? (
        <Pressable onPress={handleNext} style={styles.iconBtn} hitSlop={6}>
          <Text style={styles.iconText}>⏭</Text>
        </Pressable>
      ) : null}

      <Text style={styles.title} numberOfLines={1}>
        {currentTrack ? currentTrack.title : 'Chưa có mp3'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(22, 36, 62, 0.82)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 128, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: 260,
  },
  iconBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  iconText: {
    color: COLORS.snow,
    fontSize: 13,
  },
  playBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.warmGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  playText: {
    color: COLORS.nightBlue,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: COLORS.snow,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
});
