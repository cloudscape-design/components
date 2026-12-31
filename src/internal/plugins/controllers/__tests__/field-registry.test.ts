// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import type { FieldData, FieldDescriptor } from '../../../../../lib/components/internal/field-registry';
import { FieldRegistryController } from '../../../../../lib/components/internal/plugins/controllers/field-registry';

const field = (label: string, value = ''): FieldData<'input'> => ({
  label,
  type: 'input',
  props: { value },
  state: { invalid: false },
});

const registered = (id: number, label: string, value = '') => ({
  id: `awsui-field-${id}`,
  ...field(label, value),
});

test('onAddField calls back right away with each field already registered, then with each new field', () => {
  const controller = new FieldRegistryController();
  controller.registerField(field('first'));
  controller.registerField(field('second'));
  const listener = jest.fn();
  controller.onAddField(listener);
  controller.registerField(field('third'));
  expect(listener.mock.calls).toEqual([[registered(1, 'first')], [registered(2, 'second')], [registered(3, 'third')]]);
});

test('onAddField is not called until there is a field', () => {
  const controller = new FieldRegistryController();
  const listener = jest.fn();
  controller.onAddField(listener);
  expect(listener).not.toHaveBeenCalled();
});

test('onRemoveField is called with a field when it is cleaned up', () => {
  const controller = new FieldRegistryController();
  const registration = controller.registerField(field('first'));
  controller.registerField(field('second'));
  const listener = jest.fn();
  controller.onRemoveField(listener);
  registration.cleanup();
  registration.cleanup();
  expect(listener.mock.calls).toEqual([[registered(1, 'first')]]);
});

test('unsubscribed listeners are not called', () => {
  const controller = new FieldRegistryController();
  const registration = controller.registerField(field('Name'));
  const listeners = [jest.fn(), jest.fn(), jest.fn(), jest.fn()];
  const stops = [
    controller.onAddField(listeners[0]),
    controller.onRemoveField(listeners[1]),
    controller.onValueChange(listeners[2]),
    controller.onStateChange(listeners[3]),
  ];
  listeners[0].mockClear();
  stops.forEach(stop => stop());
  controller.registerField(field('Role'));
  registration.update({ ...field('Name', 'web-1'), state: { invalid: true } });
  registration.cleanup();
  listeners.forEach(listener => expect(listener).not.toHaveBeenCalled());
});

test('fields with the same data get different ids, which they keep on update', () => {
  const controller = new FieldRegistryController();
  const first = controller.registerField(field('Name'));
  const second = controller.registerField(field('Name'));
  const listener = jest.fn();
  controller.onValueChange(listener);
  first.update(field('Name', 'web-1'));
  expect([first.id, second.id]).toEqual(['awsui-field-1', 'awsui-field-2']);
  expect(listener).toHaveBeenCalledWith(registered(1, 'Name', 'web-1'));
});

test('setValue calls the change listener of the field with that id', async () => {
  const controller = new FieldRegistryController();
  const first = jest.fn();
  const second = jest.fn();
  controller.onFieldChanged(controller.registerField(field('first')).id, first);
  controller.onFieldChanged(controller.registerField(field('second')).id, second);

  await expect(controller.setValue('awsui-field-2', 'web-1')).resolves.toBeUndefined();
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledWith('web-1');
});

test('setValue rejects with the error the change listener throws', async () => {
  const controller = new FieldRegistryController();
  const { id } = controller.registerField(field('name'));
  controller.onFieldChanged(id, () => {
    throw new Error('The field does not accept this value.');
  });
  await expect(controller.setValue(id, 42)).rejects.toThrow('The field does not accept this value.');
});

test('setValue rejects for an id that is not registered', async () => {
  const controller = new FieldRegistryController();
  const registration = controller.registerField(field('name'));
  controller.onFieldChanged(registration.id, jest.fn());
  registration.cleanup();
  await expect(controller.setValue('awsui-field-1', 'web-1')).rejects.toThrow('No field has the id "awsui-field-1".');
});

test('a field whose document is gone is dropped and reported as removed, and setValue rejects for it', async () => {
  const controller = new FieldRegistryController();
  const gone = { defaultView: null } as unknown as Document;
  const onChange = jest.fn();
  const removed = jest.fn();
  controller.onRemoveField(removed);
  controller.onFieldChanged(controller.registerField(field('In a removed frame'), gone).id, onChange);
  controller.registerField(field('On the page'), document);
  const added = jest.fn();
  controller.onAddField(added);
  expect(added.mock.calls).toEqual([[registered(2, 'On the page')]]);
  expect(removed.mock.calls).toEqual([[registered(1, 'In a removed frame')]]);
  await expect(controller.setValue('awsui-field-1', 'web-1')).rejects.toThrow('No field has the id "awsui-field-1".');
  expect(onChange).not.toHaveBeenCalled();
});

test('onValueChange is called with the field when its value changes', () => {
  const controller = new FieldRegistryController();
  const registration = controller.registerField(field('Name'));
  const listener = jest.fn();
  controller.onValueChange(listener);
  registration.update(field('Name', 'web-1'));
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith(registered(1, 'Name', 'web-1'));
});

test('onValueChange is not called for added or removed fields, or for changes other than the value', () => {
  const controller = new FieldRegistryController();
  const listener = jest.fn();
  controller.onValueChange(listener);
  const registration = controller.registerField(field('Name'));
  registration.update({ ...field('Name'), state: { invalid: true, errorText: 'Name is required' } });
  registration.update({ ...field('Name'), props: { value: '', disabled: true } });
  registration.update({ ...field('Name'), label: 'Instance name' });
  registration.cleanup();
  expect(listener).not.toHaveBeenCalled();
});

test('onStateChange is called with the field when its label, other props or validation change', () => {
  const controller = new FieldRegistryController();
  const registration = controller.registerField(field('Name'));
  const listener = jest.fn();
  controller.onStateChange(listener);
  registration.update({ ...field('Name'), state: { invalid: true, errorText: 'Name is required' } });
  registration.update({ ...field('Name'), state: { invalid: true, errorText: 'Name is too short' } });
  registration.update(field('Name'));
  registration.update({ ...field('Name'), props: { value: '', disabled: true } });
  registration.update({ ...field('Instance name'), props: { value: '', disabled: true } });
  expect(listener.mock.calls.map(([changed]) => [changed.label, changed.props, changed.state])).toEqual([
    ['Name', { value: '' }, { invalid: true, errorText: 'Name is required' }],
    ['Name', { value: '' }, { invalid: true, errorText: 'Name is too short' }],
    ['Name', { value: '' }, { invalid: false }],
    ['Name', { value: '', disabled: true }, { invalid: false }],
    ['Instance name', { value: '', disabled: true }, { invalid: false }],
  ]);
});

test('onStateChange is not called for added or removed fields, or when only the value changes', () => {
  const controller = new FieldRegistryController();
  const listener = jest.fn();
  controller.onStateChange(listener);
  const registration = controller.registerField(field('Name'));
  registration.update(field('Name', 'web-1'));
  registration.cleanup();
  expect(listener).not.toHaveBeenCalled();
});

test('when the value and its validation change together, onValueChange is called before onStateChange', () => {
  const controller = new FieldRegistryController();
  const registration = controller.registerField(field('Name'));
  const calls: string[] = [];
  controller.onStateChange(() => calls.push('state'));
  controller.onValueChange(() => calls.push('value'));
  registration.update({ ...field('Name', 'ab'), state: { invalid: true, errorText: 'Name is too short' } });
  expect(calls).toEqual(['value', 'state']);
});

test('a consumer can keep the full list of fields from the four callbacks', () => {
  const controller = new FieldRegistryController();
  const name = controller.registerField(field('Name'));
  const fields = new Map<string, FieldDescriptor>();
  const keep = (changed: FieldDescriptor) => fields.set(changed.id, changed);
  controller.onAddField(keep);
  controller.onRemoveField(gone => fields.delete(gone.id));
  controller.onValueChange(keep);
  controller.onStateChange(keep);

  const role = controller.registerField(field('Role'));
  name.update(field('Name', 'web-1'));
  role.update({ ...field('Role'), state: { invalid: true, errorText: 'Role is required' } });
  controller.registerField(field('Region'));
  name.cleanup();

  expect([...fields.values()]).toEqual([
    { ...registered(2, 'Role'), state: { invalid: true, errorText: 'Role is required' } },
    registered(3, 'Region'),
  ]);
});

test('an existing API keeps its methods when the controller is installed again', () => {
  const first = new FieldRegistryController();
  const second = new FieldRegistryController();
  const publicApi = second.installPublic(first.installPublic());
  const internalApi = second.installInternal(first.installInternal());
  expect(publicApi.onAddField).toBe(first.onAddField);
  expect(publicApi.onRemoveField).toBe(first.onRemoveField);
  expect(publicApi.onValueChange).toBe(first.onValueChange);
  expect(publicApi.onStateChange).toBe(first.onStateChange);
  expect(publicApi.setValue).toBe(first.setValue);
  expect(internalApi.registerField).toBe(first.registerField);
  expect(internalApi.onFieldChanged).toBe(first.onFieldChanged);
});
