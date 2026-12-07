import { Alignment, EventType, Fit, Layout, Rive, RuntimeLoader, type Event } from '@rive-app/canvas';
import riveWasm from '@rive-app/canvas/rive.wasm?url';

import { FLAG_ANIMATION, METER_ARTBOARD, STATE_MACHINE } from '@/config';
import { meterCanvas, sceneCanvas } from '@/dom';

RuntimeLoader.setWasmUrl(riveWasm);
Rive.suppressDeprecationWarnings = [
  'animations-param',
  'animation-names',
  'names-array',
  'state-change-events',
  'scrub',
  'state-machine-inputs',
];

export interface RiveInstances {
  scene: Rive;
  meter: Rive;
}

interface CreateOptions {
  buffer: ArrayBuffer;
  onLoad: () => void;
  onStates: (states: string[]) => void;
}

function statesOf(event: Event): string[] {
  const data = Array.isArray(event.data) ? event.data : [event.data];
  return data.filter((state): state is string => typeof state === 'string');
}

export function createRive({ buffer, onLoad, onStates }: CreateOptions): RiveInstances {
  const scene = new Rive({
    buffer: buffer.slice(0),
    canvas: sceneCanvas,
    stateMachine: STATE_MACHINE,
    autoplay: true,
    autoBind: true,
    shouldDisableRiveListeners: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoad,
  });

  scene.on(EventType.StateChange, (event) => onStates(statesOf(event)));

  const meter = new Rive({
    buffer: buffer.slice(0),
    canvas: meterCanvas,
    artboard: METER_ARTBOARD,
    animations: [FLAG_ANIMATION],
    autoplay: false,
    shouldDisableRiveListeners: true,
    layout: new Layout({ fit: Fit.Fill, alignment: Alignment.TopLeft }),
    onLoad: () => {
      meter.scrub(FLAG_ANIMATION, 0);
      onLoad();
    },
  });

  return { scene, meter };
}
