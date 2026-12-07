import type { Rive } from '@rive-app/canvas';
import riveWasm from '@rive-app/canvas/rive.wasm?url';

import { FLAG_ANIMATION, IDLE_STATE, OUTCOME_BY_STATE, OUTCOME_INPUT, RIVE_URL, STATE_MACHINE, SWING_TRIGGER } from '@/config';
import { meterCanvas } from '@/dom';
import type { Outcome } from '@/types';

export interface SceneHandlers {
  onReady: () => void;
  onIdle: () => void;
  onBusy: () => void;
  onResult: (outcome: Outcome) => void;
}

let scene: Rive | null = null;
let meter: Rive | null = null;
let started = false;
let riveBuffer: Promise<ArrayBuffer> | null = null;

function prefetch(href: string | null | undefined): void {
  if (!href) return;
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  document.head.append(link);
}

function fetchDirect(): Promise<ArrayBuffer> {
  return fetch(RIVE_URL).then((response) => response.arrayBuffer());
}

function fetchInWorker(): Promise<ArrayBuffer> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./riv-fetch-worker.ts', import.meta.url), { type: 'module' });
    const fallback = () => {
      worker.terminate();
      resolve(fetchDirect());
    };
    worker.onmessage = (event: MessageEvent<ArrayBuffer | null>) => {
      if (!event.data) return fallback();
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = fallback;
    worker.postMessage(new URL(RIVE_URL, location.href).href);
  });
}

function loadBuffer(): Promise<ArrayBuffer> {
  riveBuffer ??= typeof Worker === 'function' ? fetchInWorker() : fetchDirect();
  return riveBuffer;
}

export function prefetchScene(): void {
  void loadBuffer();
  prefetch(document.querySelector<HTMLMetaElement>('meta[name="rive-runtime"]')?.content);
  prefetch(riveWasm);
}

export async function loadScene(handlers: SceneHandlers): Promise<void> {
  if (started) return;
  started = true;
  const [{ createRive }, buffer] = await Promise.all([import('@/scene/rive-runtime'), loadBuffer()]);
  let loaded = 0;
  const instances = createRive({
    buffer,
    onLoad: () => {
      loaded += 1;
      if (loaded < 2) return;
      resizeScene();
      handlers.onReady();
    },
    onStates: (states) => {
      if (states.includes(IDLE_STATE)) handlers.onIdle();
      else if (states.length) handlers.onBusy();
      const outcome = states.map((state) => OUTCOME_BY_STATE.get(state)).find((value) => value !== undefined);
      if (outcome) handlers.onResult(outcome);
    },
  });
  scene = instances.scene;
  meter = instances.meter;
}

export function setOutcome(outcome: Outcome): void {
  const input = scene?.stateMachineInputs(STATE_MACHINE)?.find((item) => item.name === OUTCOME_INPUT);
  if (input) input.value = outcome;
}

export function swing(): void {
  scene?.viewModelInstance?.trigger(SWING_TRIGGER)?.trigger();
}

export function setFlag(position: number): void {
  meter?.scrub(FLAG_ANIMATION, position);
}

export function showMeter(visible: boolean): void {
  meterCanvas.classList.toggle('is-on', visible);
}

export function restartScene(): void {
  scene?.reset({ stateMachine: STATE_MACHINE, autoplay: true, autoBind: true });
}

export function resizeScene(): void {
  scene?.resizeDrawingSurfaceToCanvas();
  meter?.resizeDrawingSurfaceToCanvas();
}
