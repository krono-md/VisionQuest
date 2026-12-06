import { useEffect, useRef } from "react";

import { biomeSpecAt, biomeThemeAt, journeyOverride } from "@/lib/biomes";
import { characterById } from "@/lib/journey";
import { cameraAt, clamp, computePose } from "@/lib/journey-cinema";
import {
  CELEBRATION_MS,
  runCadenceAt,
  runDurationForMeters,
  runProgressAt,
  runSpeedAt,
  WORLD_PX_PER_METER,
} from "@/lib/journey-run";
import { preloadBiomeBackdrop } from "@/lib/biome-backdrop";
import { buildScene, drawFrame } from "@/lib/run-draw";
import { preloadRunnerSprites } from "@/lib/runner-sprites";
import { cn } from "@/lib/utils";

const HUD_EMIT_MS = 90;

const sceneCache = new Map();
function getScene(variant) {
  if (!sceneCache.has(variant)) sceneCache.set(variant, buildScene(variant));
  return sceneCache.get(variant);
}

export default function RunScene({
  variant = "cutscene",
  characterId = "pebble",
  meters = 0,
  run = null,
  celebrating = false,
  reduceMotion = false,
  onProgress,
  onRunEnd,
  onRegionEnter,
  className,
}) {
  const canvasRef = useRef(null);
  const metersRef = useRef(meters);
  const celebratingRef = useRef(celebrating);
  const celebrationStartRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  const onRunEndRef = useRef(onRunEnd);
  const onRegionEnterRef = useRef(onRegionEnter);

  const worldXRef = useRef(null);
  const clockRef = useRef(0);
  const regionRef = useRef(null);
  const announcedRegionRef = useRef({ runId: null, regionId: null });
  const journeyAnchorRef = useRef(null);
  const staticRenderRef = useRef(null);

  metersRef.current = meters;
  celebratingRef.current = celebrating;
  onProgressRef.current = onProgress;
  onRunEndRef.current = onRunEnd;
  onRegionEnterRef.current = onRegionEnter;

  const runId = run?.id ?? null;

  useEffect(() => {
    celebrationStartRef.current = celebrating ? performance.now() : 0;
  }, [celebrating]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const scene = getScene(variant);
    const character = characterById(characterId);
    const reduce = reduceMotion;
    const backdropScale = () =>
      variant === "card" ? Math.min(0.6, Math.max(0.26, width / 1900)) : 0.36;

    if (worldXRef.current == null) {
      worldXRef.current = metersRef.current * WORLD_PX_PER_METER;
    }

    const runStartX = worldXRef.current;

    const activeRun = run && !reduce ? run : null;
    const duration = activeRun?.durationMs ?? runDurationForMeters(10);

    const journeyAt = (value) => {
      const base = activeRun ? activeRun.from : metersRef.current;
      const travel = activeRun ? runProgressAt(value) : 0;
      const raw = activeRun ? base + (activeRun.to - base) * travel : base;
      const override = journeyOverride();
      if (override == null) return raw;
      if (activeRun && journeyAnchorRef.current == null) journeyAnchorRef.current = base;
      return journeyAnchorRef.current == null ? override : override + (raw - journeyAnchorRef.current);
    };

    const themeFor = (value) => {
      const journeyMeters = journeyAt(value);
      const region = biomeSpecAt(journeyMeters);
      const previousRegion = regionRef.current;
      if (
        activeRun &&
        previousRegion &&
        region.unlockAt > previousRegion.unlockAt &&
        announcedRegionRef.current.regionId !== region.id
      ) {
        onRegionEnterRef.current?.(region);
        announcedRegionRef.current.regionId = region.id;
      }
      regionRef.current = region;
      const theme = biomeThemeAt(journeyMeters);
      const backdrop = theme.backdrop ?? "";
      if (canvas.dataset.backdrop !== backdrop) {
        if (backdrop) canvas.dataset.backdrop = backdrop;
        else delete canvas.dataset.backdrop;
      }
      return theme;
    };

    if (activeRun && announcedRegionRef.current.runId !== activeRun.id) {
      announcedRegionRef.current = { runId: activeRun.id, regionId: null };
    }
    const startRegion = biomeSpecAt(journeyAt(0));
    regionRef.current = startRegion;
    if (activeRun && announcedRegionRef.current.regionId == null) {
      announcedRegionRef.current.regionId = startRegion.id;
    }

    let raf = 0;
    let started = 0;
    let previous = 0;
    let cycle = 0;
    let ended = false;
    let lastEmit = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    function render(now) {

      const dt = previous ? Math.min(Math.max((now - previous) / 1000, 0), 0.05) : 1 / 60;
      const time = started ? Math.max((now - started) / 1000, 0) : 0;
      previous = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let value = 1;
      let travel = 0;
      let speed = 0;
      let mode = "idle";
      let celebrateT = 0;
      let runnerX = worldXRef.current;

      if (activeRun) {
        value = Math.min(Math.max((now - started) / duration, 0), 1);
        travel = runProgressAt(value);

        const travelPx = (activeRun.to - activeRun.from) * WORLD_PX_PER_METER;
        runnerX = runStartX + travelPx * travel;
        speed = runSpeedAt(value);
        mode = value < 1 ? "run" : "celebrate";
        if (value >= 1) {
          celebrateT = (now - started - duration) / 1000;
          if (!ended) {
            ended = true;
            onRunEndRef.current?.();
          }
        } else if (now - lastEmit >= HUD_EMIT_MS) {
          lastEmit = now;
          onProgressRef.current?.(travel);
        }
      } else if (celebratingRef.current) {
        mode = "celebrate";
        speed = 0;
        const celebrationStart = celebrationStartRef.current || now;
        celebrateT = Math.min(
          Math.max((now - celebrationStart) / 1000, 0),
          CELEBRATION_MS / 1000
        );
      } else {
        mode = "idle";
        speed = 0;
      }

      worldXRef.current = runnerX;
      clockRef.current += dt;
      const sceneTime = clockRef.current;

      const cadence = runCadenceAt(Math.min(value, 0.999));
      if (mode === "run") {
        cycle += dt / cadence;
      } else {
        cycle += dt * 0.25;
      }

      const pose = computePose({
        mode,
        cycle,
        speed,
        time: sceneTime,
      });
      pose.mode = mode;
      pose.cycle = cycle;
      pose.celebrateT = celebrateT;

      const cam = cameraAt(activeRun ? travel : value, variant, { idle: mode === "idle", time: sceneTime });

      const zoomFit = variant === "card" ? height / 200 : clamp(height / 640, 0.8, 1.35);
      const theme = themeFor(value);
      if (theme.backdrop) preloadBiomeBackdrop(theme.backdrop);
      drawFrame(ctx, {
        scene,
        width,
        height,
        camera: { ...cam, x: runnerX, y: cam.offY, zoom: cam.zoom * zoomFit },
        runnerX,
        pose,
        characterId: character.id,
        bodyColor: character.body,
        time: sceneTime,
        speed: mode === "run" ? speed : 0.06,
        celebrateT,
        runnerHeight: variant === "card" ? 180 : 160,
        backdropScale: backdropScale(),
        theme,
      });

      raf = window.requestAnimationFrame(render);
    }

    function renderStatic() {
      const mode = celebratingRef.current ? "celebrate" : activeRun ? "run" : "idle";
      const pose = computePose({
        mode,
        cycle: 0.22,
        speed: 0.55,
        time: 0.8,
      });
      pose.bobY = 0;
      pose.mode = mode;
      pose.cycle = 0.22;
      pose.celebrateT = celebratingRef.current ? 0.05 : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cam = cameraAt(celebratingRef.current ? 1 : 0.96, variant);
      const runnerX = worldXRef.current;
      const zoomFit = variant === "card" ? height / 200 : clamp(height / 640, 0.8, 1.35);
      const theme = themeFor(0);
      if (theme.backdrop) preloadBiomeBackdrop(theme.backdrop);
      drawFrame(ctx, {
        scene,
        width,
        height,
        camera: { ...cam, x: runnerX, y: cam.offY, zoom: cam.zoom * zoomFit },
        runnerX,
        pose,
        characterId: character.id,
        bodyColor: character.body,
        time: 1.2,
        speed: 0.4,
        celebrateT: celebratingRef.current ? 0.05 : 0,
        runnerHeight: variant === "card" ? 180 : 160,
        backdropScale: backdropScale(),
        theme,
      });
    }

    staticRenderRef.current = renderStatic;

    const observer = new ResizeObserver(() => {
      resize();
      renderStatic();
    });
    observer.observe(canvas);
    resize();

    let cancelled = false;
    const startTheme = biomeThemeAt(journeyAt(0));
    const aheadTheme = biomeThemeAt(journeyAt(0) + 600);
    const endTheme = activeRun ? biomeThemeAt(journeyAt(1)) : null;
    const backdropPreloads = [
      ...new Set(
        [startTheme, aheadTheme, endTheme]
          .flatMap((theme) => [theme?.backdrop, theme?.backdropPrev])
          .filter(Boolean)
      ),
    ].map((id) => preloadBiomeBackdrop(id));
    Promise.all([preloadRunnerSprites(character.id), ...backdropPreloads]).then(() => {
      if (cancelled) return;
      if (reduce || document.hidden) renderStatic();
    });

    if (reduce) {
      renderStatic();
    } else {
      started = performance.now();
      previous = started;
      renderStatic();
      raf = window.requestAnimationFrame(render);
    }

    return () => {
      cancelled = true;
      staticRenderRef.current = null;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [variant, characterId, reduceMotion, runId]);

  useEffect(() => {
    if (reduceMotion) staticRenderRef.current?.();
  }, [reduceMotion, celebrating, characterId]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("block h-full w-full", className)}
    />
  );
}

export { CELEBRATION_MS };
