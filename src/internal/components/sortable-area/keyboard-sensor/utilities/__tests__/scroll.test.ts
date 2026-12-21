// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { applyScroll } from '../scroll';

describe('applyScroll', () => {
  const element = document.createElement('div');
  jest.spyOn(element, 'clientHeight', 'get').mockImplementation(() => 10);
  jest.spyOn(element, 'scrollHeight', 'get').mockImplementation(() => 20);
  jest.spyOn(element, 'scrollTop', 'get').mockImplementation(() => 0);
  element.scrollTo = jest.fn();
  element.getBoundingClientRect = jest.fn(
    () =>
      ({
        x: 0,
        y: 0,
        width: 10,
        height: 20,
        top: 0,
        right: 0,
        bottom: 10,
        left: 0,
      }) as DOMRect
  );
  const newCoordinates = { x: 0, y: 10 };

  it('returns true if scroll was applied', () => {
    expect(applyScroll({ direction: 'down', newCoordinates, scrollableAncestors: [element] })).toBe(true);
  });

  it('returns false if scroll was not applied', () => {
    expect(applyScroll({ direction: 'up', newCoordinates, scrollableAncestors: [element] })).toBe(false);
  });

  it('scrolls a target slot below the container back into view when moving up', () => {
    element.scrollTo = jest.fn();
    jest.spyOn(element, 'scrollTop', 'get').mockImplementation(() => 0);
    // The slot sits 15px below the top of a 10px container that has 10px left to scroll.
    expect(applyScroll({ direction: 'up', newCoordinates: { x: 0, y: 15 }, scrollableAncestors: [element] })).toBe(
      true
    );
    expect(element.scrollTo).toHaveBeenCalledWith({ top: 5, behavior: 'smooth' });
  });

  it('scrolls a target slot above the container back into view when moving down', () => {
    element.scrollTo = jest.fn();
    jest.spyOn(element, 'scrollTop', 'get').mockImplementation(() => 10);
    expect(applyScroll({ direction: 'down', newCoordinates: { x: 0, y: -8 }, scrollableAncestors: [element] })).toBe(
      true
    );
    expect(element.scrollTo).toHaveBeenCalledWith({ top: 2, behavior: 'smooth' });
  });
});
