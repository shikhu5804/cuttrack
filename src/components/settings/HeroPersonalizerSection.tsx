'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  RotateCcw,
  Sparkles,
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
import { Button } from '@/components/ui/primitives';
import type { HeroBannerConfig } from '@/types/cuttrack';

export function HeroPersonalizerSection() {
  const { state, saveHeroPersonalization, resetHeroPersonalization } =
    useApp();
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
  const [savedBanner, setSavedBanner] = useState(false);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSavedBanner(false);
    setProcessingFile(true);
    try {
      const processed = await processHeroImageToEditorialBW(file);
      setPreviewUrl(processed.previewUrl);
      setPendingBlob(processed.blob);
      setRemoveImageFlag(false);
      // Default vertical crop favors portrait head framing cleanly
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

  const handleSelectPreset = (id: string, headline: string) => {
    setHeadlineMode('preset');
    setPresetId(id);
    setHeadlineText(headline);
  };

  const handleSaveHero = async () => {
    setErrorMsg(null);
    setSavedBanner(false);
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
      if (result.warning) {
        setErrorMsg(result.warning);
      }
      setPendingBlob(null);
      setRemoveImageFlag(false);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3500);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save hero personalization.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePhotoOnly = () => {
    setPreviewUrl(undefined);
    setPendingBlob(null);
    setRemoveImageFlag(true);
    setSavedBanner(false);
    setErrorMsg(null);
  };

  const handleRestoreDefault = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      await resetHeroPersonalization();
      setHeadlineMode('preset');
      setPresetId(HERO_HEADLINE_PRESETS[0].id);
      setHeadlineText(HERO_HEADLINE_PRESETS[0].headline);
      setObjectPositionX(DEFAULT_HERO_BANNER.objectPositionX);
      setObjectPositionY(DEFAULT_HERO_BANNER.objectPositionY);
      setZoom(DEFAULT_HERO_BANNER.zoom);
      setPreviewUrl(undefined);
      setPendingBlob(null);
      setRemoveImageFlag(false);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to restore default hero.'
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
    <section
      id="hero-personalizer"
      className="space-y-6 border-b border-[var(--border-subtle)] pb-10 scroll-mt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--accent-brand)]">
            Homepage Banner
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[var(--foreground)] mt-1">
            Hero Photo &amp; Headline
          </h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Upload your photo (JPG, PNG, WEBP) for instant black-and-white treatment,
            adjust framing, and choose your headline.
          </p>
        </div>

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
              <Upload className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
            )}
            {previewUrl ? 'Replace photo' : 'Upload your photo'}
          </Button>
          {previewUrl && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={saving}
              onClick={handleRemovePhotoOnly}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove photo
            </Button>
          )}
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
      </div>

      {/* Live Campaign Preview */}
      <div className="border border-[var(--border-subtle)] bg-[#0B0B0B] overflow-hidden">
        <EditorialHeroBanner
          heroConfig={livePreviewConfig}
          eyebrowLeft={profile.fullName.split(' ')[0].toUpperCase()}
          eyebrowRight="LIVE PREVIEW"
          previewMode
        />
      </div>

      {errorMsg && (
        <div className="rounded-sm border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-start gap-2.5 text-xs text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <div className="space-y-1">
            <div className="font-bold">Photo Upload / Sync Issue</div>
            <div>{errorMsg}</div>
          </div>
        </div>
      )}

      {/* Framing & Headline Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        {/* Left: Crop & Position Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted-foreground)] flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
              Adjust framing
            </span>
            <div className="flex items-center gap-1.5">
              {[
                { label: 'Left', x: 25 },
                { label: 'Center', x: 50 },
                { label: 'Right', x: 75 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setObjectPositionX(preset.x)}
                  className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border transition cursor-pointer ${
                    Math.abs(objectPositionX - preset.x) <= 5
                      ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
            <div>
              <div className="flex justify-between text-xs text-[var(--muted-foreground)] mb-1">
                <span>Horizontal Position</span>
                <span className="font-bold text-[var(--foreground)]">
                  {objectPositionX}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={objectPositionX}
                onChange={(e) => setObjectPositionX(Number(e.target.value))}
                className="w-full accent-[var(--accent-brand)] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[var(--muted-foreground)] mb-1">
                <span>Vertical Position (Keep Face Clear)</span>
                <span className="font-bold text-[var(--foreground)]">
                  {objectPositionY}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={objectPositionY}
                onChange={(e) => setObjectPositionY(Number(e.target.value))}
                className="w-full accent-[var(--accent-brand)] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[var(--muted-foreground)] mb-1">
                <span>Crop Zoom</span>
                <span className="font-bold text-[var(--foreground)]">
                  {zoom.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={1.8}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[var(--accent-brand)] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right: Motivational Headlines */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted-foreground)] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
              Motivational Headline
            </span>
            <div className="flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                onClick={() => setHeadlineMode('preset')}
                className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                  headlineMode === 'preset'
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'text-[var(--muted-foreground)]'
                }`}
              >
                Presets
              </button>
              <button
                type="button"
                onClick={() => setHeadlineMode('custom')}
                className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                  headlineMode === 'custom'
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'text-[var(--muted-foreground)]'
                }`}
              >
                Custom
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {HERO_HEADLINE_PRESETS.map((p) => {
              const selected = headlineMode === 'preset' && presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id, p.headline)}
                  className={`text-left p-3 border transition cursor-pointer ${
                    selected
                      ? 'border-[#111111] bg-[var(--accent-tint)] text-[var(--foreground)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--muted-foreground)] hover:border-[var(--accent-border)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-brand)]">
                    {p.label}
                  </div>
                  <div className="font-display text-sm font-bold uppercase leading-tight mt-1 whitespace-pre-line">
                    {p.headline}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
              Headline Text (Use line breaks for multi-line layout; last line renders in white)
            </label>
            <textarea
              rows={3}
              value={headlineText}
              onChange={(e) => {
                setHeadlineMode('custom');
                setHeadlineText(e.target.value.toUpperCase());
              }}
              placeholder="THERE ARE&#10;NO SHORTCUTS.&#10;ONLY WORK."
              className="w-full rounded-sm bg-[var(--surface-muted)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-display uppercase tracking-wide text-[var(--foreground)] focus:outline-none focus:border-[var(--accent-brand)] transition"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {savedBanner ? (
              <span className="text-xs text-[var(--accent-brand)] font-bold flex items-center gap-1.5">
                <Check className="h-4 w-4" /> Hero personalization saved
              </span>
            ) : pendingBlob ? (
              <span className="text-xs text-[var(--accent-brand)]">
                New B&amp;W portrait ready — click Save Hero Banner to apply.
              </span>
            ) : (
              <span className="text-xs text-[var(--muted-foreground)]">
                Changes sync directly to your profile.
              </span>
            )}

            <Button
              type="button"
              disabled={saving || processingFile}
              onClick={() => void handleSaveHero()}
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
      </div>
    </section>
  );
}
