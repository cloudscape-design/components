// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { createContext, ReactNode, useContext, useEffect, useRef } from 'react';

import { useStableCallback } from '@cloudscape-design/component-toolkit/internal';

import type { CheckboxProps } from '../../checkbox/interfaces';
import type { InputProps } from '../../input/interfaces';
import type { MultiselectProps } from '../../multiselect/interfaces';
import type { RadioGroupProps } from '../../radio-group/interfaces';
import type { SelectProps } from '../../select/interfaces';
import type { TextareaProps } from '../../textarea/interfaces';
import type { ToggleProps } from '../../toggle/interfaces';
import { awsuiPluginsInternal } from '../plugins/api';
import type { FieldRegistration } from '../plugins/controllers/field-registry';

export interface FieldPropsMap {
  input: Pick<InputProps, 'value' | 'disabled' | 'readOnly'>;
  textarea: Pick<TextareaProps, 'value' | 'disabled' | 'readOnly'>;
  checkbox: Pick<CheckboxProps, 'checked' | 'disabled' | 'readOnly'>;
  toggle: Pick<ToggleProps, 'checked' | 'disabled' | 'readOnly'>;
  radio: Pick<RadioGroupProps, 'value' | 'items' | 'readOnly'>;
  select: Pick<SelectProps, 'selectedOption' | 'options' | 'disabled' | 'readOnly' | 'statusType'>;
  multiselect: Pick<MultiselectProps, 'selectedOptions' | 'options' | 'disabled' | 'readOnly' | 'statusType'>;
}

export type FieldType = keyof FieldPropsMap;

export interface FieldState {
  invalid: boolean;
  errorText?: string;
}

export type FieldDescriptor<T extends FieldType = FieldType> = {
  [K in T]: {
    id: string;
    type: K;
    label: string;
    props: FieldPropsMap[K];
    state: FieldState;
  };
}[T];

export type FieldData<T extends FieldType = FieldType> = {
  [K in T]: Omit<FieldDescriptor<K>, 'id'>;
}[T];

export interface FormFieldInfo {
  label?: ReactNode;
  errorText?: ReactNode;
}

export const FormFieldInfoContext = createContext<FormFieldInfo | null>(null);

export interface FieldRegistrationProps<T extends FieldType> {
  type: T;
  props: FieldPropsMap[T];
  invalid?: boolean;
  labels?: ReadonlyArray<ReactNode>;
}

export const valueNotAccepted = () => new Error('The field does not accept this value.');

const plainText = (node: ReactNode) => (typeof node === 'string' && node.trim() ? node : undefined);

export function useFieldRegistration<T extends FieldType>(
  enabled: boolean,
  field: FieldRegistrationProps<T>,
  fireChange: (value: unknown) => void
): void {
  const formField = useContext(FormFieldInfoContext);
  const registration = useRef<FieldRegistration | null>(null);
  const stopChanges = useRef<(() => void) | null>(null);

  const label = [formField?.label, ...(field.labels ?? [])].map(plainText).find(Boolean);
  const registered = enabled && !!label;
  const { type, props } = field;
  const invalid = !!field.invalid || !!formField?.errorText;
  const errorText = plainText(formField?.errorText);

  const change = useStableCallback((next: unknown) => {
    const { disabled, readOnly }: { disabled?: boolean; readOnly?: boolean } = field.props;
    if (disabled || readOnly) {
      throw new Error(disabled ? 'The field is disabled.' : 'The field is read-only.');
    }
    fireChange(next);
  });

  useEffect(() => {
    if (!registered) {
      return;
    }
    return () => {
      stopChanges.current?.();
      stopChanges.current = null;
      registration.current?.cleanup();
      registration.current = null;
    };
  }, [registered]);

  useEffect(() => {
    if (!registered || !label) {
      return;
    }
    const state: FieldState = errorText === undefined ? { invalid } : { invalid, errorText };
    const data = { type, label, props, state } as FieldData;
    if (registration.current) {
      registration.current.update(data);
      return;
    }
    const fieldRegistry = awsuiPluginsInternal.fieldRegistry;
    registration.current = fieldRegistry.registerField(data, document);
    stopChanges.current = fieldRegistry.onFieldChanged(registration.current.id, change);
  }, [registered, label, type, props, invalid, errorText, change]);
}
