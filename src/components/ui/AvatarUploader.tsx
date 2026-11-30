'use client';

import { useRef, useState, useTransition, type ChangeEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Camera } from 'lucide-react';
import { updateAvatarUrlAction } from '@/actions/profile';
import { createClient } from '@/lib/supabase/client';
import { UserAvatar } from '@/components/ui/UserAvatar';
import type { ToastMessage } from '@/components/ui/Toast';

const MAX_RAW_BYTES = 5 * 1024 * 1024;
const TARGET_SIZE = 320;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function compressAvatarImage(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('USER_MSG:Foto tidak dapat dibaca.'));
      el.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (side <= 0) {
      throw new Error('USER_MSG:Ukuran gambar tidak valid.');
    }

    const sx = Math.floor((img.naturalWidth - side) / 2);
    const sy = Math.floor((img.naturalHeight - side) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_SIZE;
    canvas.height = TARGET_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('USER_MSG:Perangkat tidak mendukung pemrosesan foto.');
    }

    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.82)
    );
    if (!blob) {
      throw new Error('USER_MSG:Gagal menyiapkan foto. Silakan pilih foto lain.');
    }
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function extractOwnedStoragePath(avatarUrl: string | null, userId: string): string | null {
  if (!avatarUrl) return null;
  const marker = '/storage/v1/object/public/avatars/';
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return null;
  const path = avatarUrl.slice(idx + marker.length).split('?')[0];
  if (!path.startsWith(`${userId}/`)) return null;
  return path;
}

export function AvatarUploader({
  userId,
  fullName,
  currentAvatarUrl,
  onToast,
  children,
}: {
  userId: string;
  fullName: string;
  currentAvatarUrl: string | null;
  onToast: (msg: ToastMessage) => void;
  children?: ReactNode;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentAvatarUrl);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const busy = isUploading || isPending;

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type)) {
      onToast({
        type: 'error',
        text: 'Pilih foto berformat JPG atau PNG.',
      });
      return;
    }

    if (file.size > MAX_RAW_BYTES) {
      onToast({
        type: 'error',
        text: 'Ukuran foto maksimal 5 MB.',
      });
      return;
    }

    setIsUploading(true);
    try {
      const compressed = await compressAvatarImage(file);
      const supabase = createClient();
      const newPath = `${userId}/avatar-${Date.now()}.webp`;

      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(newPath, compressed, {
          contentType: 'image/webp',
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadErr) {
        onToast({
          type: 'error',
          text: 'Gagal mengunggah foto. Silakan coba lagi.',
        });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(newPath);

      const oldPath = extractOwnedStoragePath(previewUrl, userId);

      startTransition(async () => {
        const res = await updateAvatarUrlAction(publicUrl);
        if (!res.ok) {
          await supabase.storage.from('avatars').remove([newPath]);
          onToast({ type: 'error', text: res.error });
          return;
        }
        if (oldPath && oldPath !== newPath) {
          await supabase.storage.from('avatars').remove([oldPath]);
        }
        setPreviewUrl(publicUrl);
        onToast({ type: 'success', text: 'Foto profil diperbarui.' });
        router.refresh();
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.startsWith('USER_MSG:')
          ? err.message.replace('USER_MSG:', '')
          : 'Gagal memproses foto profil. Silakan coba lagi.';
      onToast({ type: 'error', text: msg });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAvatar = () => {
    if (!previewUrl) return;
    setIsUploading(true);
    const oldPath = extractOwnedStoragePath(previewUrl, userId);
    const supabase = createClient();

    startTransition(async () => {
      try {
        const res = await updateAvatarUrlAction(null);
        if (!res.ok) {
          onToast({ type: 'error', text: res.error });
          return;
        }
        if (oldPath) {
          await supabase.storage.from('avatars').remove([oldPath]);
        }
        setPreviewUrl(null);
        onToast({ type: 'success', text: 'Foto profil dihapus.' });
        router.refresh();
      } finally {
        setIsUploading(false);
      }
    });
  };

  return (
    <div className="flex items-center gap-3.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileSelect}
        className="hidden"
        aria-label="Pilih foto profil"
      />

      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        aria-label={previewUrl ? 'Ganti foto profil' : 'Unggah foto profil'}
        title="Ketuk untuk mengubah foto profil"
        className="group relative shrink-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical/50 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <UserAvatar name={fullName} avatarUrl={previewUrl} size="xl" />
        <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-surface border border-hairline shadow-sm flex items-center justify-center text-ink-secondary group-hover:text-ink transition-colors duration-150">
          <Camera className="w-3.5 h-3.5" />
        </span>
      </button>

      <div className="min-w-0 flex-1">
        {children}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="whitespace-nowrap shrink-0 text-xs font-medium text-clinical hover:underline cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Menyimpan foto...' : previewUrl ? 'Ganti foto' : 'Unggah foto'}
          </button>

          {previewUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteAvatar}
              className="whitespace-nowrap shrink-0 text-xs font-medium text-[#B91C1C] dark:text-red-400 hover:underline cursor-pointer disabled:opacity-50"
            >
              Hapus foto
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
