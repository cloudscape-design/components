// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import '../../../__a11y__/to-validate-a11y';
import Checkbox from '../../../../lib/components/checkbox';
import ExpandableSection from '../../../../lib/components/expandable-section';
import FormField from '../../../../lib/components/form-field';
import Input from '../../../../lib/components/input';
import type { FieldDescriptor } from '../../../../lib/components/internal/field-registry';
import awsuiPlugins from '../../../../lib/components/internal/plugins';
import Multiselect, { MultiselectProps } from '../../../../lib/components/multiselect';
import RadioGroup from '../../../../lib/components/radio-group';
import Select, { SelectProps } from '../../../../lib/components/select';
import Table from '../../../../lib/components/table';
import createWrapper from '../../../../lib/components/test-utils/dom';
import Textarea from '../../../../lib/components/textarea';
import Toggle from '../../../../lib/components/toggle';

jest.mock('../../../../lib/components/internal/metrics', () => ({ metrics: { sendPanoramaMetric: () => {} } }));

const ARCH = [
  { label: 'x86_64', value: 'x86_64' },
  { label: 'arm64 (Graviton)', value: 'arm64' },
];

const SUBNETS = [
  { label: 'subnet-a (us-east-1a)', value: 'subnet-a' },
  { label: 'subnet-b (us-east-1b)', value: 'subnet-b' },
  { label: 'subnet-c (us-east-1c)', value: 'subnet-c' },
];

let stopListening: (() => void) | null = null;
let fields: ReadonlyArray<FieldDescriptor> = [];

function listen() {
  const current = new Map<string, FieldDescriptor>();
  const sync = () => {
    fields = [...current.values()];
  };
  const keep = (changed: FieldDescriptor) => {
    current.set(changed.id, changed);
    sync();
  };
  const stops = [
    awsuiPlugins.fieldRegistry.onAddField(keep),
    awsuiPlugins.fieldRegistry.onRemoveField(gone => {
      current.delete(gone.id);
      sync();
    }),
    awsuiPlugins.fieldRegistry.onValueChange(keep),
    awsuiPlugins.fieldRegistry.onStateChange(keep),
  ];
  stopListening = () => stops.forEach(stop => stop());
}

const flush = () => act(() => new Promise<void>(resolve => setTimeout(resolve)));
const field = (label: string) => fields.find(descriptor => descriptor.label === label)!;
const labels = () => fields.map(descriptor => descriptor.label);
const inputProps = (label: string) => (field(label) as FieldDescriptor<'input'>).props;
const selectProps = (label: string) => (field(label) as FieldDescriptor<'select'>).props;
const valueOf = (descriptor: FieldDescriptor) => {
  switch (descriptor.type) {
    case 'checkbox':
    case 'toggle':
      return descriptor.props.checked;
    case 'select':
      return descriptor.props.selectedOption?.value ?? null;
    case 'multiselect':
      return descriptor.props.selectedOptions.map(option => option.value);
    default:
      return descriptor.props.value;
  }
};

async function setValue(label: string, value: unknown) {
  let written: Promise<void> | undefined;
  act(() => {
    written = awsuiPlugins.fieldRegistry.setValue(field(label).id, value);
    written.catch(() => {});
  });
  await flush();
  return written!;
}

const write = (label: string, value: unknown) =>
  setValue(label, value).then(
    () => true,
    () => false
  );

beforeEach(() => {
  fields = [];
  listen();
});

afterEach(() => {
  stopListening?.();
  stopListening = null;
});

function Form() {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [arch, setArch] = useState<SelectProps.Option | null>(null);
  const [radio, setRadio] = useState<string | null>(null);
  const [monitoring, setMonitoring] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [subnets, setSubnets] = useState<ReadonlyArray<MultiselectProps.Option>>([]);
  return (
    <>
      <FormField label="Name">
        <Input value={name} onChange={e => setName(e.detail.value)} />
      </FormField>
      <FormField label="Notes">
        <Textarea value={notes} onChange={e => setNotes(e.detail.value)} />
      </FormField>
      <FormField label="Architecture (select)">
        <Select selectedOption={arch} options={ARCH} onChange={e => setArch(e.detail.selectedOption)} />
      </FormField>
      <FormField label="Architecture (radio)">
        <RadioGroup value={radio} items={ARCH} onChange={e => setRadio(e.detail.value)} />
      </FormField>
      <FormField label="Monitoring">
        <Checkbox checked={monitoring} onChange={e => setMonitoring(e.detail.checked)}>
          Enable monitoring
        </Checkbox>
      </FormField>
      <FormField label="Feature">
        <Toggle checked={enabled} onChange={e => setEnabled(e.detail.checked)}>
          Enabled
        </Toggle>
      </FormField>
      <FormField label="Subnets">
        <Multiselect
          selectedOptions={subnets}
          options={SUBNETS}
          deselectAriaLabel={option => `Remove ${option?.label ?? ''}`}
          onChange={e => setSubnets(e.detail.selectedOptions)}
        />
      </FormField>
    </>
  );
}

function SelectField({ options, disabled }: { options: SelectProps.Options; disabled?: boolean }) {
  const [selected, setSelected] = useState<SelectProps.Option | null>(null);
  return (
    <FormField label="Size">
      <Select
        selectedOption={selected}
        options={options}
        disabled={disabled}
        onChange={e => setSelected(e.detail.selectedOption)}
      />
    </FormField>
  );
}

describe('registration', () => {
  test('controls in a FormField register with their type and the FormField label', async () => {
    render(<Form />);
    await flush();
    expect(fields.map(({ label, type }) => ({ label, type }))).toEqual([
      { label: 'Name', type: 'input' },
      { label: 'Notes', type: 'textarea' },
      { label: 'Architecture (select)', type: 'select' },
      { label: 'Architecture (radio)', type: 'radio' },
      { label: 'Monitoring', type: 'checkbox' },
      { label: 'Feature', type: 'toggle' },
      { label: 'Subnets', type: 'multiselect' },
    ]);
  });

  test('onAddField calls back right away with each field already on the page', async () => {
    render(<Form />);
    await flush();
    const received: string[] = [];
    const stop = awsuiPlugins.fieldRegistry.onAddField(added => {
      received.push(added.label);
    });
    expect(received).toHaveLength(7);
    stop();
  });

  test('controls outside a FormField use their accessible name', async () => {
    render(
      <>
        <Checkbox checked={false} onChange={() => {}}>
          I acknowledge the terms
        </Checkbox>
        <Toggle checked={false} onChange={() => {}}>
          Enable logging
        </Toggle>
        <Input value="" onChange={() => {}} ariaLabel="Search" />
        <Select selectedOption={null} options={ARCH} onChange={() => {}} inlineLabelText="Architecture" />
      </>
    );
    await flush();
    expect(labels()).toEqual(['I acknowledge the terms', 'Enable logging', 'Search', 'Architecture']);
  });

  test('a control without a plain-text label does not register', async () => {
    render(
      <>
        <Checkbox checked={false} onChange={() => {}} />
        <FormField label={<span>Rich label</span>}>
          <Input value="" onChange={() => {}} />
        </FormField>
      </>
    );
    await flush();
    expect(fields).toHaveLength(0);
  });

  test('options reach listeners as the application gave them', async () => {
    const items = [
      { label: 'x86_64', value: 'x86_64' },
      { label: <span>arm64</span>, value: 'arm64', description: <b>Graviton</b> },
    ];
    const options = [
      { label: 'Python', value: 'python', iconSvg: <svg /> },
      { label: 'Legacy', options: [{ label: 'Node.js 16', value: 'node16', disabled: true }] },
    ];
    render(
      <>
        <FormField label="Architecture">
          <RadioGroup value="x86_64" items={items} onChange={() => {}} />
        </FormField>
        <FormField label="Runtime">
          <Select selectedOption={null} options={options} onChange={() => {}} />
        </FormField>
      </>
    );
    await flush();
    expect((field('Architecture') as FieldDescriptor<'radio'>).props.items).toBe(items);
    expect(selectProps('Runtime').options).toBe(options);
  });

  test('password inputs do not register', async () => {
    render(
      <FormField label="Password">
        <Input type="password" value="secret" onChange={() => {}} />
      </FormField>
    );
    await flush();
    expect(fields).toHaveLength(0);
  });

  test('controls that Cloudscape uses inside other components do not register', async () => {
    render(
      <Table
        items={[{ id: 'i-1' }, { id: 'i-2' }]}
        trackBy="id"
        selectionType="multi"
        selectedItems={[]}
        columnDefinitions={[{ id: 'id', header: 'Instance', cell: item => item.id }]}
        ariaLabels={{
          selectionGroupLabel: 'Instance selection',
          allItemsSelectionLabel: () => 'Select all instances',
          itemSelectionLabel: (_, item) => `Select instance ${item.id}`,
        }}
      />
    );
    await flush();
    expect(fields).toHaveLength(0);
  });

  test('unmounting removes the fields', async () => {
    const { unmount } = render(<Form />);
    await flush();
    unmount();
    await flush();
    expect(fields).toHaveLength(0);
  });
});

describe('updates', () => {
  function RerenderingForm() {
    const [renders, setRenders] = useState(0);
    const [name, setName] = useState('');
    return (
      <>
        <button onClick={() => setRenders(renders + 1)}>Re-render</button>
        <FormField label="Name">
          <Input value={name} onChange={e => setName(e.detail.value)} />
        </FormField>
      </>
    );
  }

  test('a re-render that changes nothing about a field does not notify listeners', async () => {
    const { getByText } = render(<RerenderingForm />);
    await flush();
    let notifications = 0;
    const count = () => {
      notifications++;
    };
    const stops = [
      awsuiPlugins.fieldRegistry.onAddField(count),
      awsuiPlugins.fieldRegistry.onRemoveField(count),
      awsuiPlugins.fieldRegistry.onValueChange(count),
      awsuiPlugins.fieldRegistry.onStateChange(count),
    ];
    act(() => {
      getByText('Re-render').click();
    });
    await flush();
    expect(notifications).toBe(1);
    await write('Name', 'web-1');
    expect(notifications).toBe(2);
    stops.forEach(stop => stop());
  });

  function StatefulForm() {
    const [disabled, setDisabled] = useState(false);
    const [readOnly, setReadOnly] = useState(false);
    const [errorText, setErrorText] = useState('');
    return (
      <>
        <button onClick={() => setDisabled(!disabled)}>Toggle disabled</button>
        <button onClick={() => setReadOnly(!readOnly)}>Toggle read-only</button>
        <button onClick={() => setErrorText('Name is taken')}>Show error</button>
        <FormField label="Name" errorText={errorText}>
          <Input value="web-1" disabled={disabled} readOnly={readOnly} onChange={() => {}} />
        </FormField>
      </>
    );
  }

  test('listeners learn when a field is disabled, made read-only or gets an error, with no write', async () => {
    const { getByText } = render(<StatefulForm />);
    await flush();
    const click = async (text: string) => {
      act(() => {
        getByText(text).click();
      });
      await flush();
    };

    await click('Toggle disabled');
    expect(inputProps('Name').disabled).toBe(true);
    await click('Toggle disabled');
    expect(inputProps('Name').disabled).toBe(false);
    await click('Toggle read-only');
    expect(inputProps('Name').readOnly).toBe(true);
    await click('Show error');
    expect(field('Name').state).toMatchObject({ invalid: true, errorText: 'Name is taken' });
  });

  test('onValueChange reports writes and user edits, with the field as the page now has it', async () => {
    const { container } = render(<Form />);
    await flush();
    const changes: Array<[string, unknown]> = [];
    const stop = awsuiPlugins.fieldRegistry.onValueChange(changed => changes.push([changed.label, valueOf(changed)]));
    await write('Name', 'web-1');
    await write('Architecture (select)', ARCH[1]);
    act(() => {
      createWrapper(container).findInput()!.setInputValue('web-2');
    });
    await flush();
    expect(changes).toEqual([
      ['Name', 'web-1'],
      ['Architecture (select)', 'arm64'],
      ['Name', 'web-2'],
    ]);
    stop();
  });

  test("onValueChange is not called when only a field's state or other props change", async () => {
    const { getByText } = render(<StatefulForm />);
    await flush();
    const listener = jest.fn();
    const stop = awsuiPlugins.fieldRegistry.onValueChange(listener);
    act(() => {
      getByText('Toggle disabled').click();
    });
    act(() => {
      getByText('Show error').click();
    });
    await flush();
    expect(listener).not.toHaveBeenCalled();
    stop();
  });

  test("a write calls the control's onChange and not its onBlur", async () => {
    const calls: string[] = [];
    function Field() {
      const [name, setName] = useState('');
      return (
        <FormField label="Name">
          <Input
            value={name}
            onChange={e => {
              calls.push(`change:${e.detail.value}`);
              setName(e.detail.value);
            }}
            onBlur={() => calls.push(`blur:${name}`)}
          />
        </FormField>
      );
    }
    render(<Field />);
    await flush();
    await write('Name', 'web-1');
    expect(calls).toEqual(['change:web-1']);
    expect(valueOf(field('Name'))).toBe('web-1');
  });

  test('fields carry data only, no functions', async () => {
    render(<Form />);
    await flush();
    const values = fields.flatMap(descriptor => [...Object.values(descriptor), ...Object.values(descriptor.props)]);
    expect(values.some(value => typeof value === 'function')).toBe(false);
  });

  test('a field that a write reveals is listed once the page re-renders', async () => {
    function Logging() {
      const [enabled, setEnabled] = useState(false);
      return (
        <>
          <Toggle checked={enabled} onChange={e => setEnabled(e.detail.checked)}>
            Enable logging
          </Toggle>
          {enabled && (
            <FormField label="Log level">
              <Input value="" onChange={() => {}} />
            </FormField>
          )}
        </>
      );
    }
    render(<Logging />);
    await flush();
    expect(await write('Enable logging', true)).toBe(true);
    expect(labels()).toEqual(['Enable logging', 'Log level']);
  });
});

describe('writes', () => {
  test('each control receives the shape its onChange emits', async () => {
    render(<Form />);
    await flush();
    expect(await write('Name', 'my-instance')).toBe(true);
    expect(await write('Notes', 'some notes')).toBe(true);
    expect(await write('Architecture (select)', ARCH[1])).toBe(true);
    expect(await write('Architecture (radio)', 'arm64')).toBe(true);
    expect(await write('Monitoring', true)).toBe(true);
    expect(await write('Feature', true)).toBe(true);
    expect(await write('Subnets', [SUBNETS[0], SUBNETS[2]])).toBe(true);
    expect(fields.map(descriptor => [descriptor.label, valueOf(descriptor)])).toEqual([
      ['Name', 'my-instance'],
      ['Notes', 'some notes'],
      ['Architecture (select)', 'arm64'],
      ['Architecture (radio)', 'arm64'],
      ['Monitoring', true],
      ['Feature', true],
      ['Subnets', ['subnet-a', 'subnet-c']],
    ]);
  });

  test('each control takes only its own value type, and the consumer converts anything else', async () => {
    render(<Form />);
    await flush();
    expect(await write('Monitoring', 'true')).toBe(false);
    expect(await write('Feature', 1)).toBe(false);
    expect(await write('Name', 42)).toBe(false);
    expect(await write('Subnets', 'subnet-a')).toBe(false);
    expect(await write('Architecture (select)', 'arm64')).toBe(false);
    expect(fields.map(descriptor => [descriptor.label, valueOf(descriptor)])).toEqual([
      ['Name', ''],
      ['Notes', ''],
      ['Architecture (select)', null],
      ['Architecture (radio)', null],
      ['Monitoring', false],
      ['Feature', false],
      ['Subnets', []],
    ]);
  });

  test('setValue rejects for an id that is not registered', async () => {
    await expect(awsuiPlugins.fieldRegistry.setValue('missing', 'web-1')).rejects.toThrow(
      'No field has the id "missing".'
    );
  });

  test('disabled and read-only fields refuse writes', async () => {
    const onChange = jest.fn();
    render(
      <>
        <FormField label="Account">
          <Input value="123" readOnly={true} onChange={onChange} />
        </FormField>
        <FormField label="Engine">
          <Select selectedOption={null} options={ARCH} disabled={true} onChange={onChange} />
        </FormField>
      </>
    );
    await flush();
    expect(inputProps('Account').readOnly).toBe(true);
    expect(selectProps('Engine').disabled).toBe(true);
    expect(await write('Account', '999')).toBe(false);
    expect(await write('Engine', ARCH[1])).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('option values', () => {
  test('a Select takes one of its options, matched by value', async () => {
    render(
      <SelectField
        options={[
          { label: '2', value: 'b' },
          { label: 'Two', value: '2' },
        ]}
      />
    );
    await flush();
    expect(await write('Size', { label: 'Two' })).toBe(false);
    expect(await write('Size', { value: '2' })).toBe(true);
    expect(valueOf(field('Size'))).toBe('2');
  });

  test('a Select write passes the application its own option object', async () => {
    render(<SelectField options={ARCH} />);
    await flush();
    expect(await write('Size', { value: 'arm64' })).toBe(true);
    expect(selectProps('Size').selectedOption).toBe(ARCH[1]);
  });

  test('options inside groups can be set, and groups themselves cannot', async () => {
    render(<SelectField options={[{ label: 'Group A', options: [{ label: 'One', value: '1' }] }]} />);
    await flush();
    expect(await write('Size', { label: 'Group A' })).toBe(false);
    expect(await write('Size', { value: '1' })).toBe(true);
    expect(valueOf(field('Size'))).toBe('1');
  });

  test('disabled options and options in disabled groups are refused', async () => {
    render(
      <SelectField
        options={[
          { label: 'Old', value: 'old', disabled: true },
          { label: 'Legacy', disabled: true, options: [{ label: 'One', value: '1' }] },
        ]}
      />
    );
    await flush();
    expect(await write('Size', { value: 'old' })).toBe(false);
    expect(await write('Size', { value: '1' })).toBe(false);
  });

  test('values must match exactly', async () => {
    render(<SelectField options={ARCH} />);
    await flush();
    expect(await write('Size', { value: 'ARM64' })).toBe(false);
    expect(await write('Size', { value: 'arm64' })).toBe(true);
    expect(valueOf(field('Size'))).toBe('arm64');
  });

  test('a Multiselect write is rejected as a whole when any item does not match', async () => {
    render(<Form />);
    await flush();
    expect(await write('Subnets', [SUBNETS[0], { value: 'subnet-z' }])).toBe(false);
    expect(valueOf(field('Subnets'))).toEqual([]);
  });
});

describe('validation and state', () => {
  const validate = (value: string) => (!value ? 'Name is required' : value.length < 3 ? 'Name is too short' : '');

  function ChangeValidatedForm() {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    return (
      <FormField label="Name" errorText={error}>
        <Input
          value={name}
          onChange={e => {
            setName(e.detail.value);
            setError(validate(e.detail.value));
          }}
        />
      </FormField>
    );
  }

  function BlurValidatedForm() {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    return (
      <FormField label="Name" errorText={error}>
        <Input value={name} onChange={e => setName(e.detail.value)} onBlur={() => setError(validate(name))} />
      </FormField>
    );
  }

  test('an error from validation that runs on change reaches listeners', async () => {
    const { container } = render(<ChangeValidatedForm />);
    await flush();
    expect(await write('Name', 'ab')).toBe(true);
    expect(createWrapper(container).findFormField()!.findError()!.getElement()).toHaveTextContent('Name is too short');
    expect(field('Name')).toMatchObject({
      props: { value: 'ab' },
      state: { invalid: true, errorText: 'Name is too short' },
    });
    expect(await write('Name', 'web-1')).toBe(true);
    expect(field('Name')).toMatchObject({ props: { value: 'web-1' }, state: { invalid: false } });
  });

  test('a write does not run validation that runs only on blur', async () => {
    const { container } = render(<BlurValidatedForm />);
    await flush();
    expect(await write('Name', 'ab')).toBe(true);
    expect(createWrapper(container).findFormField()!.findError()).toBeNull();
    expect(field('Name')).toMatchObject({ props: { value: 'ab' }, state: { invalid: false } });
  });

  test('onStateChange reports errors from validation that runs on change', async () => {
    render(<ChangeValidatedForm />);
    await flush();
    const states: unknown[] = [];
    const stop = awsuiPlugins.fieldRegistry.onStateChange(changed => states.push(changed.state));
    await write('Name', 'ab');
    await write('Name', 'web-1');
    expect(states).toEqual([{ invalid: true, errorText: 'Name is too short' }, { invalid: false }]);
    stop();
  });

  test('onStateChange reports an error that appears after the write, when the user leaves the field', async () => {
    const { container } = render(<BlurValidatedForm />);
    await flush();
    const states: unknown[] = [];
    const stop = awsuiPlugins.fieldRegistry.onStateChange(changed => states.push(changed.state));
    await write('Name', 'ab');
    expect(states).toEqual([]);
    act(() => {
      fireEvent.blur(createWrapper(container).findInput()!.findNativeInput().getElement());
    });
    await flush();
    expect(states).toEqual([{ invalid: true, errorText: 'Name is too short' }]);
    stop();
  });

  test('options that finish loading reach the consumer through onStateChange', async () => {
    function LoadingSelect() {
      const [loaded, setLoaded] = useState(false);
      return (
        <>
          <button onClick={() => setLoaded(true)}>Load</button>
          <FormField label="Role">
            <Select
              selectedOption={null}
              options={loaded ? ARCH : []}
              statusType={loaded ? 'finished' : 'loading'}
              onChange={() => {}}
            />
          </FormField>
        </>
      );
    }
    const { getByText } = render(<LoadingSelect />);
    await flush();
    expect(selectProps('Role').statusType).toBe('loading');
    act(() => {
      getByText('Load').click();
    });
    await flush();
    expect(selectProps('Role')).toMatchObject({ statusType: 'finished', options: ARCH });
  });

  test('Select and Multiselect report their statusType', async () => {
    render(
      <FormField label="Role">
        <Select selectedOption={null} options={[]} statusType="loading" onChange={() => {}} />
      </FormField>
    );
    await flush();
    expect(selectProps('Role').statusType).toBe('loading');
  });
});

describe('collapsed sections', () => {
  test('a field in a collapsed ExpandableSection can be set, and the section stays collapsed', async () => {
    const { container } = render(
      <ExpandableSection headerText="Advanced settings">
        <Form />
      </ExpandableSection>
    );
    await flush();
    expect(await write('Name', 'my-instance')).toBe(true);
    expect(valueOf(field('Name'))).toBe('my-instance');
    expect(createWrapper(container).findExpandableSection()!.findExpandedContent()).toBeNull();
  });
});

describe('accessibility', () => {
  test('registration renders no markup and does not affect accessibility', async () => {
    const { container } = render(<Form />);
    await flush();
    await expect(container).toValidateA11y();
  });

  test('a programmatic write leaves the form accessible', async () => {
    const { container } = render(<Form />);
    await flush();
    await write('Architecture (select)', ARCH[1]);
    await write('Subnets', [SUBNETS[0]]);
    await expect(container).toValidateA11y();
  });
});
