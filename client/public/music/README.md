# Music Folder

Bỏ các file `.mp3` của bạn vào thư mục này (`client/public/music/`).
Sau đó thêm tên file vào mảng `DEFAULT_TRACKS` trong `client/src/components/MusicPlayer.tsx`:

```ts
export const DEFAULT_TRACKS: MusicTrack[] = [
  { id: '1', title: 'Jingle Bells', src: '/music/jingle-bells.mp3' },
  { id: '2', title: 'Last Christmas', src: '/music/last-christmas.mp3' },
];
```
