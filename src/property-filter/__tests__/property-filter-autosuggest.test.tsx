// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { render } from '@testing-library/react';

import { KeyCode } from '@cloudscape-design/test-utils-core/utils';

import { AutosuggestProps } from '../../../lib/components/autosuggest/interfaces';
import { calculatePosition } from '../../../lib/components/dropdown/dropdown-fit-handler';
import PropertyFilterAutosuggest from '../../../lib/components/property-filter/property-filter-autosuggest';
import createWrapper from '../../../lib/components/test-utils/dom';
import AutosuggestWrapper from '../../../lib/components/test-utils/dom/autosuggest';

import dropdownStyles from '../../../lib/components/dropdown/styles.selectors.js';
import tabTrapStyles from '../../../lib/components/internal/components/tab-trap/styles.selectors.js';

const options: AutosuggestProps.Options = [
  { value: '123', label: '123' },
  { value: 'abc', label: 'abc' },
];

jest.mock('../../../lib/components/dropdown/dropdown-fit-handler', () => {
  const originalModule = jest.requireActual('../../../lib/components/dropdown/dropdown-fit-handler');
  return { ...originalModule, calculatePosition: jest.fn(originalModule.calculatePosition) };
});
const actualCalculatePosition = jest.requireActual(
  '../../../lib/components/dropdown/dropdown-fit-handler'
).calculatePosition;

function renderAutosuggest(jsx: React.ReactElement) {
  const { container, rerender } = render(jsx);
  const wrapper = createWrapper(container).findAutosuggest()!;
  return { container, wrapper, rerender };
}

describe('Property filter autosuggest', () => {
  describe('filterText', () => {
    let wrapper: AutosuggestWrapper;
    beforeEach(() => {
      wrapper = renderAutosuggest(
        <PropertyFilterAutosuggest
          options={options}
          enteredTextLabel={value => value}
          value={'123'}
          onChange={() => {}}
          filterText={'abc'}
        />
      ).wrapper;
      wrapper.focus();
      wrapper.setInputValue('123');
    });
    test('is used for filtering', () => {
      expect(wrapper.findDropdown().findOptions()).toHaveLength(1);
      expect(wrapper.findDropdown().findOption(1)!.getElement()).toHaveTextContent('abc');
    });
    test('is used for highlighting', () => {
      const highlightMatch = wrapper.findDropdown().findHighlightedMatches()[0].getElement();
      expect(highlightMatch.tagName).toBe('MARK');
      expect(highlightMatch).toHaveTextContent('abc');
    });
    test('is not used for the enteredText- option', () => {
      expect(wrapper.findEnteredTextOption()!.getElement()).toHaveTextContent('123');
    });
  });
  describe('onOptionClick', () => {
    const handleSelectedSpy = jest.fn();
    let wrapper: AutosuggestWrapper;
    beforeEach(() => {
      handleSelectedSpy.mockReset();
      wrapper = renderAutosuggest(
        <PropertyFilterAutosuggest
          options={options}
          enteredTextLabel={() => ''}
          onOptionClick={handleSelectedSpy}
          value=""
          onChange={() => {}}
          statusType="finished"
          disableBrowserAutocorrect={false}
        />
      ).wrapper;
      wrapper.focus();
    });
    test('called when selecting an item with a mouse', () => {
      wrapper.selectSuggestion(1);
      expect(handleSelectedSpy).toHaveBeenCalledWith(
        expect.objectContaining({ detail: { ...options[0], option: options[0] } })
      );
    });
    test('called when selecting an item with a keyboard', () => {
      wrapper.findNativeInput().keydown(KeyCode.down);
      wrapper.findNativeInput().keydown(KeyCode.enter);
      expect(handleSelectedSpy).toHaveBeenCalledWith(
        expect.objectContaining({ detail: { ...options[0], option: options[0] } })
      );
    });
    test('could be prevented to stop dropdown from closing', () => {
      handleSelectedSpy.mockImplementation(e => {
        e.preventDefault();
      });
      wrapper.selectSuggestion(1);
      expect(handleSelectedSpy).toHaveBeenCalled();
      expect(wrapper.findDropdown().findOpenDropdown()).toBeTruthy();
    });
    test('highlight gets reset when selecting an option, even if the dropdown did not close', () => {
      handleSelectedSpy.mockImplementation(e => {
        e.preventDefault();
      });
      wrapper.findNativeInput().keydown(KeyCode.down);
      expect(wrapper.findDropdown().findHighlightedOption()!.getElement()).toHaveTextContent('123');
      wrapper.findNativeInput().keydown(KeyCode.enter);
      expect(wrapper.findDropdown().findOpenDropdown()).toBeTruthy();
      expect(wrapper.findDropdown().findHighlightedOption()).toBeNull();
    });
  });
  test('the list of suggestions to be filtered, when the input is focused', () => {
    const wrapper: AutosuggestWrapper = renderAutosuggest(
      <PropertyFilterAutosuggest
        options={options}
        enteredTextLabel={() => ''}
        value="123"
        onChange={() => {}}
        statusType="finished"
        disableBrowserAutocorrect={false}
      />
    ).wrapper;
    wrapper.focus();
    expect(wrapper.findDropdown().findOptions()).toHaveLength(1);
  });
  test('hideEnteredTextOption: stops "entered text" option from being created', () => {
    const wrapper: AutosuggestWrapper = renderAutosuggest(
      <PropertyFilterAutosuggest
        options={options}
        enteredTextLabel={() => ''}
        hideEnteredTextOption={true}
        value="123"
        onChange={() => {}}
        statusType="finished"
        disableBrowserAutocorrect={false}
      />
    ).wrapper;
    wrapper.focus();
    expect(wrapper.findEnteredTextOption()).toBeNull();
  });

  describe('disabled option', () => {
    let wrapper: AutosuggestWrapper;
    const handleSelectedSpy = jest.fn();
    const withDisabledOptions = [
      { value: 'Option 0' },
      {
        label: 'Group 1',
        options: [{ value: 'Option 1', disabled: true }, { value: 'Option 2' }],
      },
    ];
    beforeEach(() => {
      wrapper = renderAutosuggest(
        <PropertyFilterAutosuggest
          options={withDisabledOptions}
          enteredTextLabel={() => ''}
          onSelect={handleSelectedSpy}
          value=""
          onChange={() => {}}
        />
      ).wrapper;
      wrapper.focus();
    });
    test('should highlight disabled option', () => {
      wrapper.findNativeInput().keydown(KeyCode.down);
      wrapper.findNativeInput().keydown(KeyCode.down);
      expect(wrapper.findDropdown().findHighlightedOption()!.getElement()).toHaveTextContent('Option 1');
    });
    test('should not select disabled option', () => {
      wrapper.findNativeInput().keydown(KeyCode.down);
      wrapper.findNativeInput().keydown(KeyCode.down);
      wrapper.findNativeInput().keydown(KeyCode.enter);
      expect(handleSelectedSpy).not.toHaveBeenCalled();
    });
  });

  test('focuses first focusable custom form element when down arrow is pressed', () => {
    const { wrapper } = renderAutosuggest(
      <PropertyFilterAutosuggest
        options={[]}
        enteredTextLabel={() => ''}
        value=""
        onChange={() => {}}
        customForm={{
          content: (
            <div>
              <button id="first-focusable">first focusable</button>
              <button id="second-focusable">second focusable</button>
            </div>
          ),
          footer: null,
        }}
      />
    );
    wrapper.focus();

    wrapper.findNativeInput().keydown(KeyCode.up);
    expect(wrapper.find('#first-focusable')!.getElement()).not.toHaveFocus();

    wrapper.findNativeInput().keydown(KeyCode.down);
    expect(wrapper.find('#first-focusable')!.getElement()).toHaveFocus();
  });

  test('has no focus trap when no custom form and no recovery button', () => {
    const { wrapper } = renderAutosuggest(<PropertyFilterAutosuggest options={options} value="" onChange={() => {}} />);

    expect(wrapper.findByClassName(tabTrapStyles.root)!.getElement()).toHaveAttribute('tabIndex', '-1');

    wrapper.focus();

    expect(wrapper.findByClassName(tabTrapStyles.root)!.getElement()).toHaveAttribute('tabIndex', '-1');
  });

  test('has focus trap when custom form', () => {
    const { wrapper } = renderAutosuggest(
      <PropertyFilterAutosuggest
        options={[]}
        value=""
        onChange={() => {}}
        customForm={{ content: <div />, footer: <div /> }}
      />
    );

    expect(wrapper.findByClassName(tabTrapStyles.root)!.getElement()).toHaveAttribute('tabIndex', '-1');

    wrapper.focus();

    expect(wrapper.findByClassName(tabTrapStyles.root)!.getElement()).toHaveAttribute('tabIndex', '0');
  });

  test('has focus trap when recovery button', () => {
    const { wrapper } = renderAutosuggest(
      <PropertyFilterAutosuggest
        options={options}
        value=""
        onChange={() => {}}
        statusType="error"
        recoveryText="retry"
        onLoadItems={() => {}}
      />
    );

    expect(wrapper.findByClassName(tabTrapStyles.root)!.getElement()).toHaveAttribute('tabIndex', '-1');

    wrapper.focus();

    expect(wrapper.findByClassName(tabTrapStyles.root)!.getElement()).toHaveAttribute('tabIndex', '0');
  });

  describe('dropdown remeasurement', () => {
    const valueSuggestions: AutosuggestProps.Options = [
      { label: 'Identifier values', options: [{ value: 'arn:1', __labelPrefix: 'Identifier =' }] },
    ];
    type Props = Partial<React.ComponentProps<typeof PropertyFilterAutosuggest>>;
    const element = (props: Props) => (
      <PropertyFilterAutosuggest
        options={options}
        enteredTextLabel={value => value}
        value=""
        onChange={() => {}}
        statusType="finished"
        parsedStep="property"
        {...props}
      />
    );
    const remeasures = (before: Props, after: Props) => {
      const { wrapper, rerender } = renderAutosuggest(element(before));
      wrapper.focus();
      expect(wrapper.findDropdown().findOpenDropdown()).toBeTruthy();
      const calls = (calculatePosition as jest.Mock).mock.calls.length;
      rerender(element(after));
      return (calculatePosition as jest.Mock).mock.calls.length > calls;
    };
    describe('side of the dropdown', () => {
      const KEEP_DROP_BLOCK_START_ARG = 12;
      const above = [
        {
          blockSize: '100px',
          inlineSize: '100px',
          insetInlineStart: 'auto',
          dropBlockStart: true,
          dropInlineStart: false,
        },
        {
          blockSize: 10,
          inlineSize: 10,
          insetBlockStart: 500,
          insetBlockEnd: 510,
          insetInlineStart: 0,
          insetInlineEnd: 10,
        },
      ];
      const lastKeepArg = () => {
        const calls = (calculatePosition as jest.Mock).mock.calls;
        return calls[calls.length - 1][KEEP_DROP_BLOCK_START_ARG];
      };
      const isAboveTrigger = () => !!document.querySelector(`.${dropdownStyles['dropdown-drop-up']}`);
      afterEach(() => (calculatePosition as jest.Mock).mockImplementation(actualCalculatePosition));

      test('is kept when the content of the open dropdown changes', () => {
        // Only the first position is replaced, to open the dropdown above its trigger because jsdom has no geometry to
        // do so. The position after the content changed comes from the real code.
        (calculatePosition as jest.Mock).mockImplementationOnce(() => above);
        const { wrapper, rerender } = renderAutosuggest(element({ parsedStep: 'property' }));
        wrapper.focus();
        expect(lastKeepArg()).toBeUndefined();
        expect(isAboveTrigger()).toBe(true);
        rerender(element({ parsedStep: 'operator' }));
        expect(isAboveTrigger()).toBe(true);
        expect(lastKeepArg()).toBe(true);
      });
    });

    test.each([
      ['crossing a multiple of 16', 15, 16, true],
      ['staying in a bucket', 16, 31, false],
      ['crossing the last bucket boundary', 63, 64, true],
      ['growing past the capped bucket', 64, 200, false],
    ])('value length %s (%i to %i), remeasures=%s', (_, from, to, expected) => {
      expect(remeasures({ value: 'a'.repeat(from) }, { value: 'a'.repeat(to) })).toBe(expected);
    });

    test.each([
      ['property to operator', true, { parsedStep: 'property' }, { parsedStep: 'operator' }],
      ['operator to free-text', true, { parsedStep: 'operator' }, { parsedStep: 'free-text' }],
      ['no step change', false, { parsedStep: 'property' }, { parsedStep: 'property' }],
      ['status type change', true, { statusType: 'finished' }, { statusType: 'loading' }],
      ['no status change', false, { statusType: 'finished' }, { statusType: 'finished' }],
      ['custom form', true, {}, { customForm: { content: <div />, footer: null } }],
      [
        'value suggestions appearing in free text',
        true,
        { parsedStep: 'free-text' },
        { parsedStep: 'free-text', options: [...options, ...valueSuggestions] },
      ],
      [
        'value suggestions outside free text',
        false,
        { parsedStep: 'operator' },
        { parsedStep: 'operator', options: [...options, ...valueSuggestions] },
      ],
    ] as const)('%s, remeasures=%s', (_, expected, before, after) => {
      expect(remeasures(before as Props, after as Props)).toBe(expected);
    });
  });
});
