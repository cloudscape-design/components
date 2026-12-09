// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { calculatePosition, getDropdownPosition } from '../../../lib/components/dropdown/dropdown-fit-handler';

const windowSize = {
  insetBlockStart: 0,
  insetInlineStart: 0,
  inlineSize: 1000,
  blockSize: 1000,
};
const defaults = {
  dropInlineStart: false,
  dropBlockStart: false,
  blockSize: '605px',
  insetInlineStart: 'auto',
  inlineSize: '100px',
};

function getSizedElement(width: number, height: number, top = 0, left = 0) {
  const element = document.createElement('div');

  element.getBoundingClientRect = () =>
    ({ width, height, top, left, bottom: top + height, right: left + width }) as DOMRect;
  Object.defineProperty(element, 'offsetHeight', { value: height });
  Object.defineProperty(element, 'offsetWidth', { value: width });
  return element;
}

describe('getDropdownPosition', () => {
  test('prefers dropping down by default', () => {
    const trigger = getSizedElement(100, 50, 300, 100);
    const dropdown = getSizedElement(100, 300);
    expect(
      getDropdownPosition({ triggerElement: trigger, dropdownElement: dropdown, overflowParents: [windowSize] })
    ).toEqual(defaults);
  });

  test('drops up if space above is not enough', () => {
    const trigger = getSizedElement(100, 50, 900, 100);
    const dropdown = getSizedElement(100, 300);
    expect(
      getDropdownPosition({ triggerElement: trigger, dropdownElement: dropdown, overflowParents: [windowSize] })
    ).toEqual({
      ...defaults,
      dropBlockStart: true,
      blockSize: '853px',
    });
  });

  test('drops left if dropdown is too wide', () => {
    const trigger = getSizedElement(100, 50, 300, 500);
    const dropdown = getSizedElement(600, 400);
    expect(
      getDropdownPosition({ triggerElement: trigger, dropdownElement: dropdown, overflowParents: [windowSize] })
    ).toEqual({
      ...defaults,
      dropInlineStart: true,
      inlineSize: '550px',
    });
  });

  test('falls back to central position when there is not enough space from both sides', () => {
    const trigger = getSizedElement(900, 50, 300, 50);
    const dropdown = getSizedElement(900, 400);
    expect(
      getDropdownPosition({ triggerElement: trigger, dropdownElement: dropdown, overflowParents: [windowSize] })
    ).toEqual({
      ...defaults,
      inlineSize: '900px',
    });
  });

  test('supports dropdown minWidth override', () => {
    const trigger = getSizedElement(500, 50, 300, 100);
    const dropdown = getSizedElement(200, 400);
    expect(
      getDropdownPosition({
        triggerElement: trigger,
        dropdownElement: dropdown,
        overflowParents: [windowSize],
        minWidth: 300,
      })
    ).toEqual({
      ...defaults,
      inlineSize: '300px',
    });
  });

  test('dropdown can grow beyond the minWidth', () => {
    const trigger = getSizedElement(500, 50, 300, 100);
    const dropdown = getSizedElement(600, 400);
    expect(
      getDropdownPosition({
        triggerElement: trigger,
        dropdownElement: dropdown,
        overflowParents: [windowSize],
        minWidth: 300,
      })
    ).toEqual({
      ...defaults,
      inlineSize: '600px',
    });
  });

  test('minWidth is respected even when larger than trigger width', () => {
    const trigger = getSizedElement(200, 50, 300, 100);
    const dropdown = getSizedElement(100, 400);
    expect(
      getDropdownPosition({
        triggerElement: trigger,
        dropdownElement: dropdown,
        overflowParents: [windowSize],
        minWidth: 300,
      })
    ).toEqual({
      ...defaults,
      inlineSize: '300px',
    });
  });

  test('dropdown matches trigger width when trigger sticks to the right screen edge', () => {
    const trigger = getSizedElement(100, 50, 300, windowSize.inlineSize - 110);
    const dropdown = getSizedElement(100, 400);

    expect(
      getDropdownPosition({ triggerElement: trigger, dropdownElement: dropdown, overflowParents: [windowSize] })
    ).toEqual({
      ...defaults,
      dropInlineStart: true, // TODO: this value is incorrect, should be fixed, see AWSUI-16369 for details
    });
  });

  test('takes parent overflow elements when they are found', () => {
    const trigger = getSizedElement(100, 50, 300, 100);
    const dropdown = getSizedElement(100, 300);
    expect(
      getDropdownPosition({ triggerElement: trigger, dropdownElement: dropdown, overflowParents: [windowSize] })
    ).toEqual(defaults);
    const scrollableContainer = { insetBlockStart: 100, insetInlineStart: 0, blockSize: 400, inlineSize: 400 };
    expect(
      getDropdownPosition({
        triggerElement: trigger,
        dropdownElement: dropdown,
        overflowParents: [windowSize, scrollableContainer],
      })
    ).toEqual({
      ...defaults,
      dropBlockStart: true,
      blockSize: '140px',
    });
  });

  test('adjusts left offset if preferCenter=true', () => {
    const trigger = getSizedElement(100, 50, 300, 100);
    const dropdown = getSizedElement(200, 300);
    expect(
      getDropdownPosition({
        triggerElement: trigger,
        dropdownElement: dropdown,
        overflowParents: [windowSize],
        preferCenter: true,
      })
    ).toEqual({
      ...defaults,
      inlineSize: '200px',
      insetInlineStart: '-50px',
    });
  });

  test('does not change offset if preferCenter=true, but it does not fit', () => {
    const trigger = getSizedElement(100, 50, 300, 15);
    const dropdown = getSizedElement(200, 300);
    expect(
      getDropdownPosition({
        triggerElement: trigger,
        dropdownElement: dropdown,
        overflowParents: [windowSize],
        preferCenter: true,
      })
    ).toEqual({
      ...defaults,
      inlineSize: '200px',
    });
  });

  describe('with maxWidth undefined (no max constraint)', () => {
    test('can expand beyond trigger width', () => {
      const triggerElement = getSizedElement(100, 50, 300, 15);
      const dropdownElement = getSizedElement(200, 300);

      expect(
        getDropdownPosition({
          triggerElement,
          dropdownElement,
          overflowParents: [windowSize],
          maxWidth: undefined,
        })
      ).toEqual({
        ...defaults,
        inlineSize: '200px',
      });
    });

    test('can expand to content width', () => {
      const triggerElement = getSizedElement(100, 50, 300, 15);
      const dropdownElement = getSizedElement(1000, 300);

      expect(
        getDropdownPosition({
          triggerElement,
          dropdownElement,
          overflowParents: [windowSize],
          maxWidth: undefined,
        })
      ).toEqual({
        ...defaults,
        inlineSize: '935px',
      });
    });

    test('will always grow to the width of the content if possible', () => {
      const triggerElement = getSizedElement(700, 50, 300, 15);
      const dropdownElement = getSizedElement(400, 300);

      expect(
        getDropdownPosition({
          triggerElement,
          dropdownElement,
          overflowParents: [windowSize],
          maxWidth: undefined,
        })
      ).toEqual({
        ...defaults,
        inlineSize: '400px',
      });
    });
  });

  describe('with maxWidth="trigger" (constrained to trigger)', () => {
    test('cannot expand beyond trigger width', () => {
      const triggerElement = getSizedElement(100, 50, 300, 15);
      const dropdownElement = getSizedElement(200, 300);

      expect(
        getDropdownPosition({
          triggerElement,
          dropdownElement,
          overflowParents: [windowSize],
          maxWidth: 'trigger',
        })
      ).toEqual({
        ...defaults,
        inlineSize: '100px',
      });
    });
  });

  describe('with minWidth=number', () => {
    test('respects explicit minWidth pixel value', () => {
      const triggerElement = getSizedElement(100, 50, 300, 15);
      const dropdownElement = getSizedElement(50, 300);

      expect(
        getDropdownPosition({
          triggerElement,
          dropdownElement,
          overflowParents: [windowSize],
          minWidth: 80,
        })
      ).toEqual({
        ...defaults,
        inlineSize: '80px',
      });
    });
  });

  describe('with maxWidth=number', () => {
    test('respects explicit maxWidth pixel value', () => {
      const triggerElement = getSizedElement(100, 50, 300, 15);
      const dropdownElement = getSizedElement(500, 300);

      expect(
        getDropdownPosition({
          triggerElement,
          dropdownElement,
          overflowParents: [windowSize],
          maxWidth: 300,
        })
      ).toEqual({
        ...defaults,
        inlineSize: '300px',
      });
    });
  });

  describe('with maxHeight', () => {
    test('constrains blockSize with min() when maxHeight is provided', () => {
      const trigger = getSizedElement(100, 50, 300, 100);
      const dropdown = getSizedElement(100, 300);
      expect(
        getDropdownPosition({
          triggerElement: trigger,
          dropdownElement: dropdown,
          overflowParents: [windowSize],
          maxHeight: 200,
        })
      ).toEqual({
        ...defaults,
        blockSize: 'min(605px, 200px)',
      });
    });
  });

  describe('with keepDropBlockStart', () => {
    // The trigger sits at 400-450 (350px free above, 500px free below): automatic placement drops down.
    const roomBelow = () => getSizedElement(100, 50, 400, 100);
    // The trigger sits at 700-750 (650px free above, 200px free below): automatic placement drops up.
    const roomAbove = () => getSizedElement(100, 50, 700, 100);
    const getPosition = (triggerElement: HTMLElement, keepDropBlockStart?: boolean) =>
      getDropdownPosition({
        triggerElement,
        dropdownElement: getSizedElement(100, 300),
        overflowParents: [windowSize],
        keepDropBlockStart,
      });

    test('keeps automatic placement below when undefined', () => {
      expect(getPosition(roomBelow())).toEqual({ ...defaults, dropBlockStart: false, blockSize: '512px' });
    });

    test('keeps automatic placement above when undefined', () => {
      expect(getPosition(roomAbove())).toEqual({ ...defaults, dropBlockStart: true, blockSize: '636px' });
    });

    test('drops up with the height available above when true, although there is more room below', () => {
      expect(getPosition(roomBelow(), true)).toEqual({ ...defaults, dropBlockStart: true, blockSize: '357px' });
    });

    test('drops down with the height available below when false, although there is more room above', () => {
      expect(getPosition(roomAbove(), false)).toEqual({ ...defaults, dropBlockStart: false, blockSize: '202px' });
    });
  });
});

describe('calculatePosition for an interior dropdown with keepDropBlockStart', () => {
  // jsdom's window is 768px high. The flyout is the closest overflow parent, so it is not an available-space limit.
  const getInteriorPosition = (triggerTop: number, keepDropBlockStart?: boolean) => {
    const flyout = getSizedElement(300, 700, 0, 0);
    flyout.style.overflow = 'hidden';
    const trigger = getSizedElement(100, 50, triggerTop, 100);
    const dropdown = getSizedElement(100, 300, 0, 0);
    flyout.append(trigger, dropdown);
    document.body.append(flyout);
    const [position] = calculatePosition(
      dropdown as HTMLDivElement,
      trigger,
      document.createElement('div'),
      true,
      false,
      false,
      false,
      false,
      false,
      undefined,
      undefined,
      undefined,
      keepDropBlockStart
    );
    return position;
  };
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Trigger at 200-250: 200px free above, 518px free below, so automatic placement drops down.
  test('keeps automatic placement below when undefined', () => {
    expect(getInteriorPosition(200)).toMatchObject({ dropBlockStart: false, blockSize: '512px', insetBlockEnd: '0px' });
  });

  // Trigger at 500-550: 500px free above, 218px free below, so automatic placement drops up.
  test('keeps automatic placement above when undefined', () => {
    expect(getInteriorPosition(500)).toMatchObject({
      dropBlockStart: true,
      blockSize: '512px',
      insetBlockEnd: '150px',
    });
  });

  test('drops up with the height available above when true, although there is more room below', () => {
    expect(getInteriorPosition(200, true)).toMatchObject({
      dropBlockStart: true,
      blockSize: '202px',
      insetBlockEnd: '450px',
    });
  });

  test('drops down with the height available below when false, although there is more room above', () => {
    expect(getInteriorPosition(500, false)).toMatchObject({
      dropBlockStart: false,
      blockSize: '233px',
      insetBlockEnd: '0px',
    });
  });
});

describe('calculatePosition for a dropdown with keepDropBlockStart', () => {
  // jsdom's window is 768px high: the trigger at 200-250 has 200px free above and 518px free below.
  const getExteriorPosition = (keepDropBlockStart?: boolean) => {
    const trigger = getSizedElement(100, 50, 200, 100);
    const dropdown = getSizedElement(100, 300, 0, 0);
    document.body.append(trigger, dropdown);
    const [position] = calculatePosition(
      dropdown as HTMLDivElement,
      trigger,
      document.createElement('div'),
      false,
      false,
      false,
      false,
      false,
      false,
      undefined,
      undefined,
      undefined,
      keepDropBlockStart
    );
    return position;
  };
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('keeps automatic placement below when undefined', () => {
    expect(getExteriorPosition()).toMatchObject({ dropBlockStart: false });
  });

  test('drops up when true, although there is more room below', () => {
    expect(getExteriorPosition(true)).toMatchObject({ dropBlockStart: true });
  });
});

test('positions an interior dropdown above its trigger near the viewport bottom without an overflow parent', () => {
  const trigger = getSizedElement(100, 30, window.innerHeight - 50, 100);
  const dropdown = getSizedElement(150, 200);
  const container = document.createElement('div');
  const [position] = calculatePosition(dropdown, trigger, container, true, false, false, false, false, false);

  expect(position).toMatchObject({ dropBlockStart: true, insetBlockEnd: '20px' });
});
