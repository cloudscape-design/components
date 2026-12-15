// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import type { Activators, SensorContext, SensorInstance, SensorProps, UniqueIdentifier } from '@dnd-kit/core';
import { defaultCoordinates, KeyboardCode } from '@dnd-kit/core';
import { KeyboardSensorOptions } from '@dnd-kit/core';
import {
  Coordinates,
  getOwnerDocument,
  getWindow,
  isKeyboardEvent,
  subtract as getCoordinatesDelta,
} from '@dnd-kit/utilities';

import { scrollElementIntoView } from '../../../utils/scrollable-containers';
import { defaultKeyboardCodes } from './defaults';
import { EventName } from './utilities/events';
import { Listeners } from './utilities/listeners';
import { applyScroll } from './utilities/scroll';

// Heavily modified version of @dnd-kit's KeyboardSensor, to add support for "UAP"-button pointer interactions.
// https://github.com/clauderic/dnd-kit/blob/master/packages/core/src/sensors/keyboard/KeyboardSensor.ts

export type KeyboardAndUAPCoordinateGetter = (
  event: Event,
  args: {
    active: UniqueIdentifier;
    currentCoordinates: Coordinates;
    context: SensorContext;
  }
) => Coordinates | void;

type KeyboardAndUAPSensorOptions = KeyboardSensorOptions & {
  coordinateGetter: KeyboardAndUAPCoordinateGetter;
  onActivation?({ event }: { event: KeyboardEvent | MouseEvent }): void;
  canScroll?(element: Element): boolean;
};

export class KeyboardAndUAPSensor implements SensorInstance {
  public autoScrollEnabled = false;
  private referenceCoordinates: Coordinates | undefined;
  private listeners: Listeners;
  private windowListeners: Listeners;
  private attachTimeoutId: ReturnType<typeof setTimeout> | undefined;

  constructor(private props: SensorProps<KeyboardAndUAPSensorOptions>) {
    const {
      event: { target },
    } = props;

    this.props = props;
    this.listeners = new Listeners(getOwnerDocument(target));
    this.windowListeners = new Listeners(getWindow(target));
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleCancelKeyDown = this.handleCancelKeyDown.bind(this);
    this.handleCustomDirectionEvent = this.handleCustomDirectionEvent.bind(this);
    this.handleEnd = this.handleEnd.bind(this);
    this.handleCancel = this.handleCancel.bind(this);

    this.attach();
  }

  private attach() {
    this.handleStart();

    this.windowListeners.add(EventName.Resize, this.handleCancel);
    this.windowListeners.add(EventName.VisibilityChange, this.handleCancel);

    this.props.event.target?.addEventListener(EventName.Blur, this.handleEnd);

    this.attachTimeoutId = setTimeout(() => {
      if (this.cancelIfDragNodeRemoved()) {
        return;
      }
      this.listeners.add(EventName.Keydown, this.handleCancelKeyDown, true);
      this.listeners.add(EventName.Keydown, this.handleKeyDown);
      this.listeners.add(EventName.CustomDown, this.handleCustomDirectionEvent);
      this.listeners.add(EventName.CustomUp, this.handleCustomDirectionEvent);
    });
  }

  private handleStart() {
    const { activeNode, onStart } = this.props;
    const node = activeNode.node.current;

    if (node) {
      scrollElementIntoView(node);
    }

    onStart(defaultCoordinates);
  }

  // dnd-kit has no hook to tell a sensor that its context was unmounted, so a drag that is interrupted by an unmount
  // (for example a modal that closes) never ends by itself. The dragged element being gone is the signal for it.
  private isDragNodeRemoved() {
    return !this.props.activeNode.node.current?.isConnected;
  }

  // Ends a drag whose element was removed without acting on the event, so that the keys that follow are not affected.
  private cancelIfDragNodeRemoved() {
    if (!this.isDragNodeRemoved()) {
      return false;
    }
    this.detach();
    this.props.onCancel();
    return true;
  }

  private handleKeyDown(event: Event) {
    if (this.cancelIfDragNodeRemoved()) {
      return;
    }
    if (isKeyboardEvent(event)) {
      const { options } = this.props;
      const { keyboardCodes = defaultKeyboardCodes } = options;
      const { code } = event;

      if (keyboardCodes.end.indexOf(code) !== -1) {
        this.handleEnd(event);
        return;
      }

      switch (code) {
        case KeyboardCode.Up:
          this.handleDirectionalMove(event, 'up');
          break;
        case KeyboardCode.Down:
          this.handleDirectionalMove(event, 'down');
          break;
      }
    }
  }

  // Cancelling is handled in the capture phase. From React 17 on, React listens on the root container instead of
  // the document, and the sortable area stops Escape from propagating from there so that it does not also close
  // e.g. a modal. Escape would then never reach a document listener in the bubble phase.
  private handleCancelKeyDown(event: Event) {
    if (this.cancelIfDragNodeRemoved()) {
      return;
    }
    const { keyboardCodes = defaultKeyboardCodes } = this.props.options;
    if (isKeyboardEvent(event) && keyboardCodes.cancel.indexOf(event.code) !== -1) {
      event.stopPropagation();
      this.handleCancel(event);
    }
  }

  private handleCustomDirectionEvent(event: Event) {
    if (this.cancelIfDragNodeRemoved()) {
      return;
    }
    switch (event.type) {
      case EventName.CustomUp:
        this.handleDirectionalMove(event, 'up');
        break;
      case EventName.CustomDown:
        this.handleDirectionalMove(event, 'down');
        break;
    }
  }

  private handleDirectionalMove(event: Event, direction: 'up' | 'down') {
    const { active, context, options } = this.props;
    const { coordinateGetter } = options;
    const { collisionRect } = context.current;
    const currentCoordinates = collisionRect ? { x: collisionRect.left, y: collisionRect.top } : defaultCoordinates;

    if (!this.referenceCoordinates) {
      this.referenceCoordinates = currentCoordinates;
    }

    const newCoordinates = coordinateGetter(event, {
      active,
      context: context.current,
      currentCoordinates,
    });

    if (newCoordinates) {
      const scrollableAncestors = context.current.scrollableAncestors.filter(
        element => options.canScroll?.(element) ?? true
      );

      const scrolled = applyScroll({ currentCoordinates, direction, newCoordinates, scrollableAncestors });

      if (!scrolled) {
        this.handleMove(event, getCoordinatesDelta(newCoordinates, this.referenceCoordinates));
      }
    }
  }

  private handleMove(event: Event, coordinates: Coordinates) {
    const { onMove } = this.props;

    event.preventDefault();
    onMove(coordinates);
  }

  private handleEnd(event: Event) {
    const { onEnd } = this.props;

    event.preventDefault();
    this.detach();
    onEnd();
  }

  private handleCancel(event: Event) {
    const { onCancel } = this.props;

    if (event.type !== EventName.Blur) {
      event.preventDefault();
    }
    this.detach();
    onCancel();
  }

  private detach() {
    // The keyboard listeners are added asynchronously. If the drag ends before that, they must not be added at all.
    clearTimeout(this.attachTimeoutId);
    this.props.event.target?.removeEventListener(EventName.Blur, this.handleEnd);

    this.listeners.removeAll();
    this.windowListeners.removeAll();
  }

  static activators: Activators<KeyboardAndUAPSensorOptions> = [
    {
      eventName: 'onKeyDown',
      handler: (event: React.KeyboardEvent, { keyboardCodes = defaultKeyboardCodes, onActivation }, { active }) => {
        const { code } = event.nativeEvent;

        if (keyboardCodes.start.indexOf(code) !== -1) {
          const activator = active.activatorNode.current;

          if (activator && event.target !== activator) {
            return false;
          }

          event.preventDefault();

          onActivation?.({ event: event.nativeEvent });

          return true;
        }

        return false;
      },
    },
    {
      eventName: 'onClick',
      handler: ({ nativeEvent: event }: React.MouseEvent, { onActivation }) => {
        if (event.button !== 0) {
          return false;
        }

        onActivation?.({ event });

        return true;
      },
    },
  ];
}
