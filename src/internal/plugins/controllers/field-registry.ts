// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import type { FieldData, FieldDescriptor } from '../../field-registry';

export type FieldListener = (field: FieldDescriptor) => void;

export type FieldChangeListener = (value: unknown) => void;

export interface FieldRegistration {
  id: string;
  update(field: FieldData): void;
  cleanup(): void;
}

export interface FieldRegistryApiPublic {
  onAddField(listener: FieldListener): () => void;
  onRemoveField(listener: FieldListener): () => void;
  onValueChange(listener: FieldListener): () => void;
  onStateChange(listener: FieldListener): () => void;
  setValue(id: string, value: unknown): Promise<void>;
}

export interface FieldRegistryApiInternal {
  registerField(field: FieldData, ownerDocument?: Document): FieldRegistration;
  onFieldChanged(id: string, listener: FieldChangeListener): () => void;
}

interface Entry {
  field: FieldDescriptor;
  ownerDocument?: Document;
  onChange: FieldChangeListener | null;
}

const VALUE_PROPS = {
  input: 'value',
  textarea: 'value',
  radio: 'value',
  checkbox: 'checked',
  toggle: 'checked',
  select: 'selectedOption',
  multiselect: 'selectedOptions',
} as const;

function isLive(entry: Entry) {
  try {
    return !entry.ownerDocument || entry.ownerDocument.defaultView !== null;
  } catch {
    return false;
  }
}

function valueOf(field: FieldData): unknown {
  switch (field.type) {
    case 'checkbox':
    case 'toggle':
      return field.props.checked;
    case 'select':
      return field.props.selectedOption?.value ?? null;
    case 'multiselect':
      return JSON.stringify(field.props.selectedOptions.map(option => option.value));
    default:
      return field.props.value;
  }
}

function sameApartFromValue(a: FieldData, b: FieldData) {
  if (a.label !== b.label || a.state.invalid !== b.state.invalid || a.state.errorText !== b.state.errorText) {
    return false;
  }
  const valueProp = VALUE_PROPS[a.type];
  const aProps: Record<string, unknown> = a.props;
  const bProps: Record<string, unknown> = b.props;
  const keys = new Set([...Object.keys(aProps), ...Object.keys(bProps)]);
  return [...keys].every(key => key === valueProp || aProps[key] === bProps[key]);
}

export class FieldRegistryController {
  #entries = new Map<string, Entry>();
  #addListeners = new Set<FieldListener>();
  #removeListeners = new Set<FieldListener>();
  #valueListeners = new Set<FieldListener>();
  #stateListeners = new Set<FieldListener>();
  #nextId = 1;

  #prune = () => {
    for (const [id, entry] of this.#entries) {
      if (!isLive(entry)) {
        this.#entries.delete(id);
        this.#removeListeners.forEach(listener => listener(entry.field));
      }
    }
  };

  onAddField = (listener: FieldListener) => {
    this.#prune();
    this.#addListeners.add(listener);
    [...this.#entries.values()].forEach(entry => listener(entry.field));
    return () => {
      this.#addListeners.delete(listener);
    };
  };

  onRemoveField = (listener: FieldListener) => {
    this.#removeListeners.add(listener);
    return () => {
      this.#removeListeners.delete(listener);
    };
  };

  onValueChange = (listener: FieldListener) => {
    this.#valueListeners.add(listener);
    return () => {
      this.#valueListeners.delete(listener);
    };
  };

  onStateChange = (listener: FieldListener) => {
    this.#stateListeners.add(listener);
    return () => {
      this.#stateListeners.delete(listener);
    };
  };

  setValue = (id: string, value: unknown) => {
    const entry = this.#entries.get(id);
    if (!entry || !isLive(entry) || !entry.onChange) {
      return Promise.reject(new Error(`No field has the id "${id}".`));
    }
    try {
      entry.onChange(value);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  };

  registerField = (field: FieldData, ownerDocument?: Document): FieldRegistration => {
    const id = `awsui-field-${this.#nextId++}`;
    const entry: Entry = { field: { ...field, id }, ownerDocument, onChange: null };
    this.#prune();
    this.#entries.set(id, entry);
    this.#addListeners.forEach(listener => listener(entry.field));
    return {
      id,
      update: next => {
        const valueChanged = valueOf(entry.field) !== valueOf(next);
        const stateChanged = !sameApartFromValue(entry.field, next);
        entry.field = { ...next, id };
        this.#prune();
        if (!this.#entries.has(id)) {
          return;
        }
        const changed = entry.field;
        if (valueChanged) {
          this.#valueListeners.forEach(listener => listener(changed));
        }
        if (stateChanged) {
          this.#stateListeners.forEach(listener => listener(changed));
        }
      },
      cleanup: () => {
        if (this.#entries.delete(id)) {
          this.#removeListeners.forEach(listener => listener(entry.field));
        }
      },
    };
  };

  onFieldChanged = (id: string, listener: FieldChangeListener) => {
    const entry = this.#entries.get(id);
    if (entry) {
      entry.onChange = listener;
    }
    return () => {
      if (entry?.onChange === listener) {
        entry.onChange = null;
      }
    };
  };

  installPublic(api: Partial<FieldRegistryApiPublic> = {}): FieldRegistryApiPublic {
    api.onAddField ??= this.onAddField;
    api.onRemoveField ??= this.onRemoveField;
    api.onValueChange ??= this.onValueChange;
    api.onStateChange ??= this.onStateChange;
    api.setValue ??= this.setValue;
    return api as FieldRegistryApiPublic;
  }

  installInternal(api: Partial<FieldRegistryApiInternal> = {}): FieldRegistryApiInternal {
    api.registerField ??= this.registerField;
    api.onFieldChanged ??= this.onFieldChanged;
    return api as FieldRegistryApiInternal;
  }
}
