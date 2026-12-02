'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EditorialHeroBanner } from '@/components/dashboard/EditorialHeroBanner';
import { processHeroImageToEditorialBW } from '@/lib/hero-image';
import {
  DEFAULT_HERO_BANNER,
  HERO_HEADLINE_PRESETS,
} from '@/lib/hero-presets';
import { Button, Modal } from '@/components/ui/primitives';
import type { HeroBannerConfig } from '@/types/cuttrack';

interface HeroPhotoModalProps {
  open: boolean;
  onClose: () => void;
}

export function HeroPhotoModal({ open, onClose }: HeroPhotoModalProps) {
  const { state, saveHeroPersonalization, resetHeroPersonalization } = useApp();
  const profile = state.profile!;
  const existing = profile.heroBanner;

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [headlineMode, setHeadlineMode] = useState<'preset' | 'custom'>(
    existing?.headlineMode ?? DEFAULT_HERO_BANNER.headlineMode
  );
  const [presetId, setPresetId] = useState<string>(
    existing?.presetId ?? HERO_HEADLINE_PRESETS[0].id
  );
  const [headlineText, setHeadlineText] = useState<string>(
    existing?.headline ?? DEFAULT_HERO_BANNER.headline
  );
  const [objectPositionX, setObjectPositionX] = useState<number>(
    existing?.objectPositionX ?? DEFAULT_HERO_BANNER.objectPositionX
  );
  const [objectPositionY, setObjectPositionY] = useState<number>(
    existing?.objectPositionY ?? DEFAULT_HERO_BANNER.objectPositionY
  );
  const [zoom, setZoom] = useState<number>(
    existing?.zoom ?? DEFAULT_HERO_BANNER.zoom
  );

  const [previewUrl, setPreviewUrl] = useState<string | undefined>(
    existing?.imageUrl
  );
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [removeImageFlag, setRemoveImageFlag] = useState(false);

  const [processingFile, setProcessingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setProcessingFile(true);
    try {
      const processed = await processHeroImageToEditorialBW(file);
      setPreviewUrl(processed.previewUrl);
      setPendingBlob(processed.blob);
      setRemoveImageFlag(false);
      setObjectPositionX(50);
      setObjectPositionY(22);
      setZoom(1);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to process photograph.'
      );
    } finally {
      setProcessingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      const result = await saveHeroPersonalization({
        headline: headlineText,
        headlineMode,
        presetId: headlineMode === 'preset' ? presetId : undefined,
        objectPositionX,
        objectPositionY,
        zoom,
        imageBlob: pendingBlob,
        removeImage: removeImageFlag,
      });
      setPreviewUrl(result.heroBanner.imageUrl);
      setPendingBlob(null);
      setRemoveImageFlag(false);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePhoto = () => {
    setPreviewUrl(undefined);
    setPendingBlob(null);
    setRemoveImageFlag(true);
    setErrorMsg(null);
  };

  const handleRestoreDefault = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      await resetHeroPersonalization();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to restore default.'
      );
    } finally {
      setSaving(false);
    }
  };

  const livePreviewConfig: HeroBannerConfig = {
    imageUrl: previewUrl,
    headline: headlineText,
    headlineMode,
    presetId,
    objectPositionX,
    objectPositionY,
    zoom,
    updatedAt: '',
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change Photo"
      subtitle="Upload a JPG, JPEG, PNG, or WEBP photo. Black-and-white treatment is applied automatically."
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={processingFile || saving}
              onClick={() => fileInputRef.current?.click()}
            >
              {processingFile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-[#93FC04]" />
              )}
              {previewUrl ? 'Replace photo' : 'Upload your photo'}
            </Button>

            {previewUrl && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={handleRemovePhoto}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove photo
              </Button>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={saving}
            onClick={() => void handleRestoreDefault()}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore default
          </Button>
        </div>

        {/* Live Preview */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#949494]">
            Preview
          </div>
          <div className="border border-[#282828] bg-[#000000] overflow-hidden">
            <EditorialHeroBanner
              heroConfig={livePreviewConfig}
              eyebrowLeft={`PREVIEW · ${profile.fullName.split(' ')[0].toUpperCase()}`}
              previewMode
            />
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-sm border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <div>{errorMsg}</div>
          </div>
        )}

        {/* Adjust framing + Headline */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-5 space-y-3 border border-[#282828] bg-[#141414] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#949494] flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-[#93FC04]" />
                Adjust framing
              </span>
              <div className="flex items-center gap-1">
                {[
                  { label: 'Left', x: 25 },
                  { label: 'Center', x: 50 },
                  { label: 'Right', x: 75 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setObjectPositionX(preset.x)}
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border transition cursor-pointer ${
                      Math.abs(objectPositionX - preset.x) <= 5
                        ? 'border-[#93FC04] bg-[#93FC04] text-[#111111]'
                        : 'border-[#282828] bg-[#161616] text-[#949494] hover:text-[#F5F5F5]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#949494] mb-1">
                <span>Horizontal</span>
                <span className="font-bold text-[#F5F5F5]">{objectPositionX}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={objectPositionX}
                onChange={(e) => setObjectPositionX(Number(e.target.value))}
                className="w-full accent-[#93FC04] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#949494] mb-1">
                <span>Vertical (Keep face clear)</span>
                <span className="font-bold text-[#F5F5F5]">{objectPositionY}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={objectPositionY}
                onChange={(e) => setObjectPositionY(Number(e.target.value))}
                className="w-full accent-[#93FC04] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#949494] mb-1">
                <span>Zoom</span>
                <span className="font-bold text-[#F5F5F5]">{zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={1.8}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#93FC04] cursor-pointer"
              />
            </div>
          </div>

          <div className="md:col-span-7 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {HERO_HEADLINE_PRESETS.map((p) => {
                const selected = headlineMode === 'preset' && presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setHeadlineMode('preset');
                      setPresetId(p.id);
                      setHeadlineText(p.headline);
                    }}
                    className={`text-left p-2.5 border transition cursor-pointer ${
                      selected
                        ? 'border-[#93FC04] bg-[#93FC04]/12 text-[#F5F5F5]'
                        : 'border-[#282828] bg-[#141414] text-[#949494] hover:border-[#93FC04]/60 hover:text-[#F5F5F5]'
                    }`}
                  >
                    <div className="font-display text-xs font-bold uppercase leading-tight whitespace-pre-line">
                      {p.headline}
                    </div>
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              value={headlineText}
              onChange={(e) => {
                setHeadlineMode('custom');
                setHeadlineText(e.target.value.toUpperCase());
              }}
              placeholder="STRONGER&#10;EVERY DAY.&#10;BUILT BY&#10;DISCIPLINE."
              className="w-full rounded-sm bg-[#161616] border border-[#2C2C2C] px-3 py-2 text-sm font-display uppercase tracking-wide text-[#F5F5F5] focus:outline-none focus:border-[#93FC04] transition"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#282828]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={saving || processingFile}
            onClick={() => void handleSave()}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

