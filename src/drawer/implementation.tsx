// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import React, { RefObject, useEffect, useImperativeHandle, useRef } from 'react';
import clsx from 'clsx';

import { Portal, useStableCallback, useUniqueId } from '@cloudscape-design/component-toolkit/internal';

import { useRuntimeDrawerContext } from '../app-layout/runtime-drawer/use-runtime-drawer-context';
import { useAppLayoutToolbarDesignEnabled } from '../app-layout/utils/feature-flags';
import InternalButton from '../button/internal';
import { BuiltInErrorBoundary } from '../error-boundary/internal';
import { useInternalI18n } from '../i18n/context';
import { getBaseProps } from '../internal/base-component';
import FocusLock from '../internal/components/focus-lock';
import { getAllFocusables, isFocusable } from '../internal/components/focus-lock/utils';
import PanelResizeHandle from '../internal/components/panel-resize-handle';
import { fireNonCancelableEvent } from '../internal/events';
import { InternalBaseComponentProps } from '../internal/hooks/use-base-component';
import { useEffectOnUpdate } from '../internal/hooks/use-effect-on-update';
import { createWidgetizedComponent } from '../internal/widgets';
import InternalLiveRegion from '../live-region/internal';
import { getLimitedValue } from '../split-panel/utils/size-utils';
import InternalStatusIndicator from '../status-indicator/internal';
import { DrawerProps } from './interfaces';
import { getVisualHandlePosition, useContainerSize, useDrawerResize } from './use-drawer-resize';
import { useStickyFooter } from './use-sticky-footer';
import { computeSize, DEFAULT_MIN_SIZE, DEFAULT_SIZE, getPositionStyles } from './utils';

import styles from './styles.css.js';
import testClasses from './test-classes/styles.css.js';

type DrawerInternalProps = DrawerProps &
  InternalBaseComponentProps & {
    __ref?: React.Ref<DrawerProps.Ref>;
  };

export function DrawerImplementation({
  header,
  footer,
  children,
  loading,
  i18nStrings,
  disableContentPaddings,
  __internalRootRef,
  __ref,
  headerActions,
  position = 'static',
  placement = 'end',
  offset,
  size,
  resizable = false,
  minSize = DEFAULT_MIN_SIZE,
  maxSize,
  onResize,
  stickyOffset,
  zIndex,
  closeAction,
  hideCloseAction = false,
  backdrop = false,
  open,
  onClose,
  ariaLabel,
  ariaLabelledby,
  focusBehavior,
  role,
  ...restProps
}: DrawerInternalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const returnFocusTargetRef = useRef<HTMLElement | null>(null);

  const baseProps = getBaseProps(restProps);
  const isToolbar = useAppLayoutToolbarDesignEnabled();
  const i18n = useInternalI18n('drawer');

  const containerSize = useContainerSize({
    enabled: resizable,
    position,
    placement,
    panelRef: frameRef,
  });
  // A positioned drawer starts at the offset of its anchored edge, which leaves less room to grow.
  const anchorOffset = position === 'absolute' || position === 'fixed' ? (offset?.[placement] ?? 0) : 0;
  const availableSize = containerSize !== undefined ? Math.max(0, containerSize - anchorOffset) : undefined;
  const effectiveMaxSize = Math.min(maxSize ?? Number.POSITIVE_INFINITY, availableSize ?? Number.POSITIVE_INFINITY);
  const effectiveSize = getLimitedValue(minSize, size ?? DEFAULT_SIZE, effectiveMaxSize);
  const handleResize = useStableCallback((newSize: number) =>
    fireNonCancelableEvent(onResize, { size: getLimitedValue(minSize, newSize, effectiveMaxSize) })
  );
  const resizeHandlers = useDrawerResize({
    placement,
    currentSize: effectiveSize,
    minSize,
    maxSize: effectiveMaxSize,
    panelRef: frameRef,
    onResize: handleResize,
  });

  const positionStyles = getPositionStyles({
    position,
    placement,
    offset,
    stickyOffset,
    zIndex,
    size: resizable ? effectiveSize : size,
  });
  // The resize handle must stay on the drawer's edge while a positioned drawer scrolls its content, so a
  // resizable drawer is laid out by a frame that holds the handle and the drawer container.
  // Static and sticky drawers aren't sized by the position styles.
  const frameStyle = resizable
    ? {
        ...positionStyles.style,
        ...(position === 'absolute' || position === 'fixed' ? {} : computeSize({ placement, size: effectiveSize })),
      }
    : undefined;
  const headerId = useUniqueId('drawer-header');
  const defaultRegionLabelledBy = header ? headerId : undefined;
  ariaLabelledby = ariaLabelledby ?? (ariaLabel ? undefined : defaultRegionLabelledBy);
  role = role ?? (position === 'static' ? 'presentation' : 'region');
  const roleProps =
    role === 'region'
      ? { role: 'region', tabIndex: -1, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }
      : {};
  const containerProps = {
    ref: containerRef,
    ...roleProps,
    style: resizable ? undefined : positionStyles.style,
    className: clsx(
      styles.drawer,
      loading && styles['content-with-paddings'],
      isToolbar && styles['with-toolbar'],
      !!footer && styles['with-footer'],
      closeAction && !hideCloseAction && styles['has-close-action'],
      positionStyles.className
    ),
  };

  const focusIn = useStableCallback(() => {
    returnFocusTargetRef.current = document.activeElement as HTMLElement;
    if (containerRef.current && isFocusable(containerRef.current)) {
      containerRef.current.focus();
    } else if (containerRef.current) {
      getAllFocusables(containerRef.current)[0]?.focus();
    }
  });

  const focusOut = useStableCallback(() => {
    if (focusBehavior?.returnFocus) {
      focusBehavior.returnFocus();
    } else if (returnFocusTargetRef.current && returnFocusTargetRef.current.isConnected) {
      returnFocusTargetRef.current.focus();
    }
    returnFocusTargetRef.current = null;
  });

  const autoFocusRef = useRef(false);
  autoFocusRef.current = focusBehavior?.autoFocus ?? true;

  // The use-effect-on-update ensures no focus transition on component's initial render.
  // If focus transition is needed - the drawerRef.current.focus() should be used instead.
  useEffectOnUpdate(() => {
    if (open === undefined) {
      return;
    }
    if (open && autoFocusRef.current) {
      focusIn();
    }
    if (!open) {
      focusOut();
    }
  }, [open, focusIn, focusOut]);

  const handleClose = useStableCallback((method: 'close-action' | 'backdrop-click' | 'escape') =>
    fireNonCancelableEvent(onClose, { method })
  );

  useImperativeHandle(
    __ref,
    () => ({ focus: () => containerRef.current?.focus(), setSize: (size: number) => handleResize(size) }),
    [handleResize]
  );

  const runtimeDrawerContext = useRuntimeDrawerContext({ rootRef: __internalRootRef as RefObject<HTMLElement> });
  const hasAdditionalDrawerAction = !!runtimeDrawerContext?.isExpandable;
  const isPositioned = position === 'absolute' || position === 'fixed';
  const wrapPositionedBody = (content: React.ReactNode) =>
    isPositioned ? <div className={styles['positioned-body']}>{content}</div> : content;
  const { isSticky: isFooterSticky } = useStickyFooter({
    rootRef: __internalRootRef as RefObject<HTMLElement>,
    drawerRef: containerRef,
    footerRef,
    isPositioned,
  });

  const wrapResizableFrame = (content: React.ReactNode) =>
    resizable ? (
      <div
        ref={frameRef}
        className={clsx(styles['resizable-frame'], styles[`resizable-frame-${placement}`])}
        style={frameStyle}
      >
        <div className={clsx(styles['resize-handle-container'], styles[`handle-${placement}`])}>
          <PanelResizeHandle
            className={testClasses['resize-handle']}
            position={getVisualHandlePosition(placement)}
            ariaLabel={i18nStrings?.resizeHandleAriaLabel}
            tooltipText={i18nStrings?.resizeHandleTooltipText}
            ariaValuenow={resizeHandlers.relativeSize}
            onKeyDown={resizeHandlers.onKeyDown}
            onDirectionClick={resizeHandlers.onDirectionClick}
            onPointerDown={resizeHandlers.onPointerDown}
          />
        </div>
        {content}
      </div>
    ) : (
      content
    );

  const showBackdrop = backdrop && (position === 'fixed' || position === 'absolute');
  const trapFocus = focusBehavior?.trapFocus ?? showBackdrop;

  useEffect(() => {
    if (!showBackdrop) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose('escape');
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showBackdrop, handleClose]);

  const drawer = (
    <div
      {...baseProps}
      className={clsx(baseProps.className, styles.root, testClasses.root, open === false && styles.hidden)}
      ref={__internalRootRef}
    >
      {showBackdrop && (
        <div
          className={clsx(styles.backdrop, testClasses.backdrop, styles[`backdrop-${position}`])}
          style={{ zIndex }}
          onClick={() => handleClose('backdrop-click')}
        />
      )}
      <FocusLock disabled={!trapFocus} className={styles['focus-trap']}>
        {wrapResizableFrame(
          <div {...containerProps}>
            {wrapPositionedBody(
              loading ? (
                <InternalStatusIndicator type="loading">
                  <InternalLiveRegion tagName="span">
                    {i18n('i18nStrings.loadingText', i18nStrings?.loadingText)}
                  </InternalLiveRegion>
                </InternalStatusIndicator>
              ) : (
                <>
                  {header && (
                    <div
                      className={clsx(
                        styles.header,
                        runtimeDrawerContext && styles['with-runtime-context'],
                        hasAdditionalDrawerAction && styles['with-additional-action'],
                        hideCloseAction && styles['hide-close-action']
                      )}
                    >
                      <span id={headerId}>{header}</span>
                      {headerActions && <div className={styles['header-actions']}>{headerActions}</div>}
                    </div>
                  )}
                  {closeAction && !hideCloseAction && (
                    <div className={styles['close-action']}>
                      <InternalButton
                        variant="icon"
                        iconName="close"
                        {...closeAction}
                        className={testClasses['close-action']}
                        onClick={() => handleClose('close-action')}
                      />
                    </div>
                  )}
                  <div
                    className={clsx(
                      styles['test-utils-drawer-content'],
                      styles.content,
                      !disableContentPaddings && styles['content-with-paddings']
                    )}
                  >
                    <BuiltInErrorBoundary>{children}</BuiltInErrorBoundary>
                  </div>
                  {footer && (
                    <div
                      ref={footerRef}
                      className={clsx(styles.footer, {
                        [styles['is-sticky']]: isFooterSticky,
                      })}
                    >
                      {footer}
                    </div>
                  )}
                </>
              )
            )}
          </div>
        )}
      </FocusLock>
    </div>
  );

  return position === 'fixed' ? <Portal>{drawer}</Portal> : drawer;
}

export const createWidgetizedDrawer = createWidgetizedComponent(DrawerImplementation);
