import { useEffect } from 'react';
import { Platform } from 'react-native';
import type { MovementInput } from '@our-little-christmas/shared';

interface UseControlsOptions {
  enabled: boolean;
  onMoveInput: (input: MovementInput) => void;
  onHugToggle: () => void;
  onCancel: () => void;
  onChatOpen?: () => void;
}

/**
 * Keyboard controls from spec:
 * - WASD / Arrow keys: screen-relative normalized movement (including diagonals)
 * - E: start or end hug
 * - T: open chat box
 * - Esc: cancel interaction
 */
export function useControls({ enabled, onMoveInput, onHugToggle, onCancel, onChatOpen }: UseControlsOptions) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || typeof window === 'undefined') return;

    const pressed = new Set<string>();

    const emitDirection = () => {
      let x = 0;
      let z = 0;
      if (pressed.has('ArrowLeft') || pressed.has('KeyA')) x -= 1;
      if (pressed.has('ArrowRight') || pressed.has('KeyD')) x += 1;
      if (pressed.has('ArrowUp') || pressed.has('KeyW')) z -= 1;
      if (pressed.has('ArrowDown') || pressed.has('KeyS')) z += 1;

      const mag = Math.hypot(x, z);
      onMoveInput(mag > 0 ? { x: x / mag, z: z / mag } : { x: 0, z: 0 });
    };

    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === 'KeyE' && !e.repeat) {
        onHugToggle();
        return;
      }
      if (e.code === 'KeyT' && !e.repeat) {
        e.preventDefault();
        if (pressed.size > 0) {
          pressed.clear();
          onMoveInput({ x: 0, z: 0 });
        }
        onChatOpen?.();
        return;
      }
      if (e.code === 'Escape' && !e.repeat) {
        onCancel();
        return;
      }

      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
        ].includes(e.code)
      ) {
        pressed.add(e.code);
        emitDirection();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (pressed.delete(e.code)) {
        emitDirection();
      }
    };

    const onBlur = () => {
      if (pressed.size > 0) {
        pressed.clear();
        onMoveInput({ x: 0, z: 0 });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      onMoveInput({ x: 0, z: 0 });
    };
  }, [enabled, onMoveInput, onHugToggle, onCancel, onChatOpen]);
}
