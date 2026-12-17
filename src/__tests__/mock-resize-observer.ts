// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { act } from '@testing-library/react';

// Records observed elements so tests can emulate size changes of specific elements.
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  private elements = new Set<Element>();

  constructor(private callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }

  observe(element: Element) {
    this.elements.add(element);
  }

  unobserve(element: Element) {
    this.elements.delete(element);
  }

  disconnect() {
    this.elements.clear();
  }

  static resize(element: Element, inlineSize: number, blockSize = 0) {
    const size = [{ inlineSize, blockSize }];
    const entry = { target: element, contentBoxSize: size, borderBoxSize: size } as unknown as ResizeObserverEntry;
    act(() => {
      for (const observer of FakeResizeObserver.instances) {
        if (observer.elements.has(element)) {
          observer.callback([entry], observer);
        }
      }
    });
  }
}

export function mockResizeObserver() {
  const originalResizeObserver = window.ResizeObserver;

  beforeEach(() => {
    FakeResizeObserver.instances = [];
    window.ResizeObserver = FakeResizeObserver;
  });

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  return FakeResizeObserver.resize;
}
