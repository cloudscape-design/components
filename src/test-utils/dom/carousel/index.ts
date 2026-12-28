// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { ComponentWrapper, ElementWrapper } from '@cloudscape-design/test-utils-core/dom';
import { escapeSelector } from '@cloudscape-design/test-utils-core/utils';

import ButtonWrapper from '../button';

import testStyles from '../../../carousel/test-classes/styles.selectors.js';

export default class CarouselWrapper extends ComponentWrapper {
  static rootSelector: string = testStyles.root;

  findHeader(): ElementWrapper | null {
    return this.findByClassName(testStyles.header);
  }

  findPreviousButton(): ButtonWrapper {
    return this.findComponent(`.${testStyles['previous-button']}`, ButtonWrapper)!;
  }

  findNextButton(): ButtonWrapper {
    return this.findComponent(`.${testStyles['next-button']}`, ButtonWrapper)!;
  }

  /**
   * Finds the button that pauses and resumes automatic rotation. Returns null when `autoRotate` is not set.
   */
  findPlayPauseButton(): ButtonWrapper | null {
    return this.findComponent(`.${testStyles['play-pause-button']}`, ButtonWrapper);
  }

  /**
   * Returns an empty array for the numbers variant.
   */
  findPageIndicators(): Array<ElementWrapper<HTMLButtonElement>> {
    return this.findAllByClassName<HTMLButtonElement>(testStyles.indicator);
  }

  /**
   * @param index 1-based index of the page indicator to return.
   */
  findPageIndicatorByIndex(index: number): ElementWrapper<HTMLButtonElement> | null {
    return this.find<HTMLButtonElement>(`.${testStyles.indicator}:nth-child(${index})`);
  }

  findActivePageIndicator(): ElementWrapper<HTMLButtonElement> | null {
    return this.findByClassName<HTMLButtonElement>(testStyles['indicator-active']);
  }

  /**
   * Returns the visible text for the numbers variant.
   */
  findPagesCompactText(): ElementWrapper | null {
    return this.findByClassName(testStyles['pages-compact']);
  }

  /**
   * Returns all items, including the ones that aren't shown.
   */
  findItems(): Array<ElementWrapper<HTMLDivElement>> {
    return this.findAllByClassName<HTMLDivElement>(testStyles.item);
  }

  /**
   * @param id ID of the item to return.
   */
  findItemById(id: string): ElementWrapper<HTMLDivElement> | null {
    return this.find<HTMLDivElement>(`.${testStyles.item}[data-testid="${escapeSelector(id)}"]`);
  }

  /**
   * Returns the items on the current page.
   */
  findActiveItems(): Array<ElementWrapper<HTMLDivElement>> {
    return this.findAllByClassName<HTMLDivElement>(testStyles['item-active']);
  }
}
