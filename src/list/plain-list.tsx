// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { ReactNode } from 'react';
import clsx from 'clsx';

import { getBaseProps } from '../internal/base-component';
import InternalStructuredItem, { StructuredItemProps } from '../internal/components/structured-item';
import { InternalBaseComponentProps } from '../internal/hooks/use-base-component';
import { ListProps } from './interfaces';

import styles from './styles.css.js';
import testClasses from './test-classes/styles.css.js';

type InternalPlainListProps<T = any> = InternalBaseComponentProps &
  Omit<ListProps<T>, 'sortable' | 'sortDisabled' | 'onSortingChange' | 'i18nStrings'>;

type ListRootProps = InternalBaseComponentProps &
  Pick<ListProps, 'tagOverride' | 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> & {
    children: ReactNode;
  };

type PlainListItemsProps<T> = Pick<ListProps<T>, 'items' | 'renderItem' | 'disablePaddings' | 'disableItemPaddings'>;

export const extractValidStructuredItemProps = ({ content, secondaryContent, icon, actions }: StructuredItemProps) => ({
  content,
  secondaryContent,
  icon,
  actions,
});

export function ListRoot({
  tagOverride: Tag = 'ul',
  ariaLabel,
  ariaLabelledby,
  ariaDescribedby,
  __internalRootRef,
  children,
  ...rest
}: ListRootProps) {
  const baseProps = getBaseProps(rest);
  return (
    <Tag
      ref={__internalRootRef}
      {...baseProps}
      className={clsx(baseProps.className, styles.root, testClasses.root)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
    >
      {children}
    </Tag>
  );
}

export function PlainListItems<T>({ items, renderItem, disablePaddings, disableItemPaddings }: PlainListItemsProps<T>) {
  return (
    <>
      {items?.map(item => {
        const { id, ...structuredItemProps } = renderItem(item);
        return (
          <li
            key={id}
            data-testid={id}
            className={clsx(
              styles.item,
              testClasses.item,
              disablePaddings && styles['disable-paddings'],
              disableItemPaddings && styles['disable-item-paddings']
            )}
          >
            <InternalStructuredItem
              {...extractValidStructuredItemProps(structuredItemProps)}
              disablePaddings={disableItemPaddings}
            />
          </li>
        );
      })}
    </>
  );
}

// A List without sortable support. Use it where sorting is never needed: InternalList imports @dnd-kit.
export default function InternalPlainList<T = any>({
  items,
  renderItem,
  disablePaddings,
  disableItemPaddings,
  ...rest
}: InternalPlainListProps<T>) {
  return (
    <ListRoot {...rest}>
      <PlainListItems
        items={items}
        renderItem={renderItem}
        disablePaddings={disablePaddings}
        disableItemPaddings={disableItemPaddings}
      />
    </ListRoot>
  );
}
