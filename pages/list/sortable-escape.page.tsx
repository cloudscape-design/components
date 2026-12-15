// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useContext, useEffect, useRef, useState } from 'react';

import { Button, Drawer, Modal, Popover, SpaceBetween } from '~components';
import Dropdown from '~components/dropdown/internal';
import List, { ListProps } from '~components/list';

import AppContext, { AppContextType } from '../app/app-context';

// A keyboard-sortable list inside containers that react to Escape themselves.
// ?container=none | modal | drawer | drawer-no-backdrop | popover | dropdown

const i18nStrings: ListProps['i18nStrings'] = {
  dragHandleAriaLabel: 'Drag handle',
  dragHandleAriaDescription:
    "Use Space or Enter to activate drag for an item, then use the arrow keys to move the item's position. To complete the position move, use Space or Enter, or to discard the move, use Escape.",
  liveAnnouncementDndStarted: (position, total) => `Picked up item at position ${position} of ${total}`,
  liveAnnouncementDndDiscarded: 'Reordering canceled',
  liveAnnouncementDndItemReordered: (initialPosition, currentPosition, total) =>
    initialPosition === currentPosition
      ? `Moving item back to position ${currentPosition} of ${total}`
      : `Moving item to position ${currentPosition} of ${total}`,
  liveAnnouncementDndItemCommitted: (initialPosition, finalPosition, total) =>
    initialPosition === finalPosition
      ? `Item moved back to its original position ${initialPosition} of ${total}`
      : `Item moved from position ${initialPosition} to position ${finalPosition} of ${total}`,
};

interface Item {
  id: string;
  content: string;
}

const initialItems: readonly Item[] = ['One', 'Two', 'Three', 'Four'].map(content => ({ id: content, content }));

type PageContext = React.Context<AppContextType<{ container: string }>>;

export default function SortableEscapePage() {
  const {
    urlParams: { container = 'none' },
  } = useContext(AppContext as PageContext);
  const [open, setOpen] = useState(false);
  const [closeCount, setCloseCount] = useState(0);
  const [items, setItems] = useState<readonly Item[]>(initialItems);
  const [showList, setShowList] = useState(true);
  // Ending a keyboard drag whose handle was removed still commits it, so the removed items are filtered out again.
  const removedIds = useRef(new Set<string>());
  // Counts the Escape key presses that reach a listener on the document, as an app's own shortcut would see them.
  const [documentEscapeCount, setDocumentEscapeCount] = useState(0);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDocumentEscapeCount(count => count + 1);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const close = () => {
    setOpen(false);
    setCloseCount(count => count + 1);
  };

  const list = showList && (
    <List
      ariaLabel="Sortable list"
      items={items}
      sortable={true}
      i18nStrings={i18nStrings}
      renderItem={item => ({ id: item.id, content: item.content })}
      onSortingChange={event => setItems(event.detail.items.filter(item => !removedIds.current.has(item.id)))}
    />
  );
  const content = (
    <>
      <span data-testid="container-content" />
      {list}
    </>
  );

  return (
    <article>
      <h1>Escape during a keyboard drag: {container}</h1>
      <SpaceBetween size="s" direction="horizontal">
        {container !== 'none' && container !== 'popover' && (
          <Button onClick={() => setOpen(true)} data-testid="open">
            Open
          </Button>
        )}
        <Button onClick={() => setShowList(false)} data-testid="unmount-list">
          Unmount list
        </Button>
        <Button
          onClick={() => {
            removedIds.current.add(initialItems[0].id);
            setItems(current => current.filter(item => !removedIds.current.has(item.id)));
          }}
          data-testid="remove-first-item"
        >
          Remove first item
        </Button>
      </SpaceBetween>
      <div data-testid="close-count">{closeCount}</div>
      <div data-testid="document-escape-count">{documentEscapeCount}</div>

      {container === 'none' && content}
      {container === 'modal' && (
        <Modal visible={open} onDismiss={close} header="Modal">
          {content}
        </Modal>
      )}
      {(container === 'drawer' || container === 'drawer-no-backdrop') && open && (
        <Drawer position="fixed" backdrop={container === 'drawer'} onClose={close} header={<span>Drawer</span>}>
          {content}
        </Drawer>
      )}
      {container === 'popover' && (
        <Popover triggerType="custom" size="large" header="Popover" content={content}>
          <Button data-testid="open">Open</Button>
        </Popover>
      )}
      {container === 'dropdown' && (
        <Dropdown
          open={open}
          onEscape={close}
          onOutsideClick={close}
          trigger={<Button onClick={() => setOpen(current => !current)}>Open</Button>}
          content={<div style={{ padding: 8 }}>{content}</div>}
        />
      )}
    </article>
  );
}
