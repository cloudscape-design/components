// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { render } from '@testing-library/react';

import { KeyCode } from '@cloudscape-design/test-utils-core/utils';

import { AutosuggestProps } from '../../../lib/components/autosuggest/interfaces';
import PropertyFilterAutosuggest from '../../../lib/components/property-filter/property-filter-autosuggest';
import createWrapper from '../../../lib/components/test-utils/dom';
import AutosuggestWrapper from '../../../lib/components/test-utils/dom/autosuggest';
import { createDropdownGeometry, measureOptionsList } from '../../__tests__/dropdown-geometry-model';

import tabTrapStyles from '../../../lib/components/internal/components/tab-trap/styles.selectors.js';
import customFormStyles from '../../../lib/components/property-filter/styles.selectors.js';

const options: AutosuggestProps.Options = [
  { value: '123', label: '123' },
  { value: 'abc', label: 'abc' },
];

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
    describe('layout of the open dropdown after the content changes', () => {
      // The real position calculation runs against this geometry (see `measureOptionsList`). The trigger leaves 118px
      // below it and 518px above it. The dropdown is at least 300px wide (200px for a custom form, which is 120px wide)
      // and at most 465px.
      const measureContent = (dropdown: HTMLElement) =>
        dropdown.querySelector(`.${customFormStyles['custom-content-wrapper']}`)
          ? { width: 120, height: 62 }
          : measureOptionsList(dropdown);
      let geometry: ReturnType<typeof createDropdownGeometry>;
      beforeEach(() => {
        geometry = createDropdownGeometry({ trigger: { left: 100, top: 568, width: 400, height: 32 }, measureContent });
      });
      afterEach(() => geometry.restore());

      const open = (props: Props) => {
        const rendered = renderAutosuggest(element(props));
        rendered.wrapper.focus();
        expect(rendered.wrapper.findDropdown().findOpenDropdown()).toBeTruthy();
        return rendered;
      };
      const layoutLaidOutFor = (props: Props) => {
        const { container, wrapper } = renderAutosuggest(element(props));
        wrapper.focus();
        return geometry.appliedLayout(container);
      };
      const rows = (...lengths: number[]): AutosuggestProps.Options =>
        lengths.map((length, index) => ({ value: `x${index}`, label: 'x'.repeat(length) }));
      const row = (length: number) => rows(length);
      const loadingText = 'Loading the results from the server now.';
      const longSuggestions: AutosuggestProps.Options = [
        {
          label: 'Identifier values',
          options: [{ value: 'arn:aws:iam::123456789012:role/Administrator', __labelPrefix: 'Identifier =' }],
        },
      ];

      // `applied` is what the dropdown shows after the content changed. `modelled` is what the dropdown looks like when
      // it is laid out for the new content from scratch, which is what the geometry implies for the new content.
      test.each([
        ['crossing a multiple of 16', 15, 16, '305px', '308px', '308px'],
        ['crossing a multiple of 32', 31, 32, '353px', '356px', '356px'],
        ['crossing a multiple of 48', 47, 48, '401px', '404px', '404px'],
        ['crossing the last bucket boundary', 63, 64, '449px', '452px', '452px'],
        ['staying in a bucket', 16, 31, '308px', '308px', '353px'],
        ['growing past the capped bucket', 64, 200, '452px', '452px', '465px'],
      ])(
        'value length %s (%i to %i): width %s, then %s; laid out again it would be %s',
        (_, from, to, before, applied, modelled) => {
          const { rerender, container } = open({ value: 'a'.repeat(from) });
          expect(geometry.appliedLayout(container).inlineSize).toBe(before);
          rerender(element({ value: 'a'.repeat(to) }));
          expect(geometry.appliedLayout(container).inlineSize).toBe(applied);
          expect(layoutLaidOutFor({ value: 'a'.repeat(to) }).inlineSize).toBe(modelled);
        }
      );

      test.each([
        [
          'property to operator',
          '380px',
          '440px',
          '440px',
          { parsedStep: 'property', options: row(40) },
          { parsedStep: 'operator', options: row(60) },
        ],
        [
          'operator to free-text',
          '440px',
          '320px',
          '320px',
          { parsedStep: 'operator', options: row(60) },
          { parsedStep: 'free-text', options: row(20) },
        ],
        [
          'no step change',
          '380px',
          '380px',
          '440px',
          { parsedStep: 'property', options: row(40) },
          { parsedStep: 'property', options: row(60) },
        ],
        [
          'status type change',
          '300px',
          '380px',
          '380px',
          { statusType: 'finished' },
          { statusType: 'loading', loadingText },
        ],
        [
          'no status change',
          '380px',
          '380px',
          '440px',
          { statusType: 'finished', options: row(40) },
          { statusType: 'finished', options: row(60) },
        ],
        [
          'custom form',
          '380px',
          '200px',
          '200px',
          { options: row(40) },
          { customForm: { content: <div />, footer: null } },
        ],
        [
          'value suggestions appearing in free text',
          '300px',
          '431px',
          '431px',
          { parsedStep: 'free-text' },
          { parsedStep: 'free-text', options: [...options, ...longSuggestions] },
        ],
        [
          'value suggestions outside free text',
          '300px',
          '300px',
          '431px',
          { parsedStep: 'operator' },
          { parsedStep: 'operator', options: [...options, ...longSuggestions] },
        ],
      ] as const)(
        '%s: width %s, then %s; laid out again it would be %s',
        (_, first, applied, modelled, before, after) => {
          const { rerender, container } = open(before as Props);
          expect(geometry.appliedLayout(container).inlineSize).toBe(first);
          rerender(element(after as Props));
          expect(geometry.appliedLayout(container).inlineSize).toBe(applied);
          expect(layoutLaidOutFor(after as Props).inlineSize).toBe(modelled);
        }
      );

      test('keeps the dropdown above the trigger when a new step makes it too low for the space below', () => {
        const { rerender, container } = open({ parsedStep: 'property', options: rows(40, 41, 42, 43) });
        expect(geometry.appliedLayout(container)).toEqual({
          side: 'above',
          inlineSize: '389px',
          maxBlockSize: '512px',
          offset: '100%',
        });
        rerender(element({ parsedStep: 'operator', options: row(20) }));
        expect(geometry.appliedLayout(container)).toEqual({
          side: 'above',
          inlineSize: '320px',
          maxBlockSize: '512px',
          offset: '100%',
        });
        // A dropdown that is laid out for the first time with this content opens below the trigger.
        expect(layoutLaidOutFor({ parsedStep: 'operator', options: row(20) })).toEqual({
          side: 'below',
          inlineSize: '320px',
          maxBlockSize: '109px',
          offset: '',
        });
      });

      test('keeps the dropdown below the trigger when a changed status makes it too high for the space below', () => {
        const threeRows = [...options, { value: 'zzz', label: 'zzz' }];
        const { rerender, container } = open({ options: threeRows });
        expect(geometry.appliedLayout(container)).toEqual({
          side: 'below',
          inlineSize: '300px',
          maxBlockSize: '109px',
          offset: '',
        });
        rerender(element({ options: threeRows, statusType: 'loading', loadingText }));
        expect(geometry.appliedLayout(container)).toEqual({
          side: 'below',
          inlineSize: '380px',
          maxBlockSize: '109px',
          offset: '',
        });
        // A dropdown that is laid out for the first time with this content opens above the trigger.
        expect(layoutLaidOutFor({ options: threeRows, statusType: 'loading', loadingText })).toEqual({
          side: 'above',
          inlineSize: '380px',
          maxBlockSize: '512px',
          offset: '100%',
        });
      });
    });
  });
});
