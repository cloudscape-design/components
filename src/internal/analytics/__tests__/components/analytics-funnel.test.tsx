// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react';

import Button from '../../../../../lib/components/button';
import Cards from '../../../../../lib/components/cards';
import Container from '../../../../../lib/components/container';
import ExpandableSection from '../../../../../lib/components/expandable-section';
import FormField from '../../../../../lib/components/form-field';
import Header from '../../../../../lib/components/header';
import { FunnelMetrics, PerformanceMetrics } from '../../../../../lib/components/internal/analytics';
import {
  AnalyticsFunnel,
  AnalyticsFunnelStep,
  AnalyticsFunnelSubStep,
  CREATION_EDIT_FLOW_DONE_EVENT_NAME,
} from '../../../../../lib/components/internal/analytics/components/analytics-funnel';
import { useFunnel, useFunnelSubStep } from '../../../../../lib/components/internal/analytics/hooks/use-funnel';
import { DATA_ATTR_FUNNEL_INTERACTION_ID } from '../../../../../lib/components/internal/analytics/selectors';
import Modal from '../../../../../lib/components/modal';
import Table from '../../../../../lib/components/table';
import Wizard from '../../../../../lib/components/wizard';
import { mockedFunnelInteractionId, mockFunnelMetrics, mockInnerText, mockPerformanceMetrics } from '../mocks';

jest.mock('../../../../../lib/components/internal/environment', () => ({
  THEME: 'polaris',
  ALWAYS_VISUAL_REFRESH: true,
  PACKAGE_SOURCE: '',
  PACKAGE_VERSION: '',
}));

describe('AnalyticsFunnel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockFunnelMetrics();
    mockPerformanceMetrics();
  });

  test('renders children', () => {
    const { getByText } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <div>Child Content</div>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    const childElement = getByText('Child Content');
    expect(childElement).toBeInTheDocument();
  });

  test('adds analytics data attributes to root node', () => {
    const ChildComponent = () => {
      const { funnelProps } = useFunnel();

      return <div data-testid="root" {...funnelProps} />;
    };

    const optionalStepNumbers = [1, 3];
    const totalFunnelSteps = 5;

    const { getByTestId } = render(
      <AnalyticsFunnel
        funnelType="single-page"
        optionalStepNumbers={optionalStepNumbers}
        totalFunnelSteps={totalFunnelSteps}
      >
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    // Check if the root element has a specific data attribute
    expect(getByTestId('root')).toHaveAttribute(DATA_ATTR_FUNNEL_INTERACTION_ID, expect.any(String));
  });

  test('calls funnelStart when the component renders', () => {
    render(<AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1} />);
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStart).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelStart).toHaveBeenCalledWith(
      expect.objectContaining({
        funnelNameSelector: expect.any(String),
      })
    );
  });

  test('calls funnelComplete and taskCompletionData when the form is submitted without errors', async () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();

      return <button onClick={funnelSubmit}>Submit</button>;
    };

    const { getByText } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    fireEvent.click(getByText('Submit')); // Trigger the button click event
    await waitFor(() => {
      expect(FunnelMetrics.funnelComplete).toHaveBeenCalledTimes(1);
      expect(PerformanceMetrics.taskCompletionData).toHaveBeenCalledTimes(1);
    });
  });

  test('does not call funnelComplete or taskCompletionData when the form is submitted with errors', () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = ({ renderError }: { renderError: boolean }) => {
      const { funnelSubmit } = useFunnel();

      return (
        <>
          <button onClick={funnelSubmit}>Submit</button>
          <FormField errorText={renderError ? 'An error' : undefined} />
        </>
      );
    };

    const { getByText, rerender } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent renderError={false} />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    fireEvent.click(getByText('Submit')); // Trigger the button click event

    rerender(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent renderError={true} />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelComplete).not.toHaveBeenCalled();
    expect(PerformanceMetrics.taskCompletionData).not.toHaveBeenCalled();
  });

  test('calls funnelComplete once when the form is unmounted during the validation phase', () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();

      return <button onClick={funnelSubmit}>Submit</button>;
    };

    const { getByText, unmount } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    fireEvent.click(getByText('Submit')); // Trigger the button click event
    unmount();

    expect(FunnelMetrics.funnelComplete).toHaveBeenCalledTimes(1);
    expect(PerformanceMetrics.taskCompletionData).toHaveBeenCalledTimes(1);

    act(() => void jest.runAllTimers());
    expect(FunnelMetrics.funnelComplete).toHaveBeenCalledTimes(1);
    expect(PerformanceMetrics.taskCompletionData).toHaveBeenCalledTimes(1);
  });

  test('does not emit events while the form is in a loading state', () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();

      return <button onClick={funnelSubmit}>Submit</button>;
    };

    const { getByText, rerender } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
        <Button />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    fireEvent.click(getByText('Submit')); // Trigger the button click event

    rerender(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
        <Button loading={true} />
      </AnalyticsFunnel>
    );

    act(() => void jest.runOnlyPendingTimers());

    expect(FunnelMetrics.funnelComplete).not.toHaveBeenCalled();
    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();
    expect(FunnelMetrics.funnelCancelled).not.toHaveBeenCalled();

    rerender(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
        <Button />
      </AnalyticsFunnel>
    );

    jest.runAllTimers();

    expect(FunnelMetrics.funnelComplete).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();
    expect(FunnelMetrics.funnelCancelled).not.toHaveBeenCalled();
  });

  test('calls funnelSuccessful when the component unmounts directly after submitting', () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();

      return <button onClick={funnelSubmit}>Submit</button>;
    };

    const { unmount, getByText } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());
    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();

    fireEvent.click(getByText('Submit')); // Trigger the button click event

    unmount();
    expect(FunnelMetrics.funnelSuccessful).toHaveBeenCalledTimes(1);
  });

  test('does not call funnelSuccessful when the form is submitted without errors but not unmounted', () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();

      return <button onClick={funnelSubmit}>Submit</button>;
    };

    const { getByText } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());
    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();

    fireEvent.click(getByText('Submit')); // Trigger the button click event

    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();
  });

  test('calls funnelSuccessful when the form is submitted and then later unmounted', () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();

      return <button onClick={funnelSubmit}>Submit</button>;
    };

    const { unmount, getByText } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());
    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();

    fireEvent.click(getByText('Submit')); // Trigger the button click event

    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelSuccessful).not.toHaveBeenCalled();

    unmount();

    expect(FunnelMetrics.funnelSuccessful).toHaveBeenCalledTimes(1);
  });

  test('calls funnelCancelled when the component is unmounted without submitting', () => {
    // ChildComponent is a sample component that renders a button to call funnelCancel
    const ChildComponent = () => {
      const { funnelCancel } = useFunnel();

      return <button onClick={funnelCancel}>Cancel</button>;
    };

    const { unmount } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());
    expect(FunnelMetrics.funnelCancelled).not.toHaveBeenCalled();

    unmount();

    expect(FunnelMetrics.funnelComplete).not.toHaveBeenCalled();
    expect(FunnelMetrics.funnelCancelled).toHaveBeenCalledTimes(1);
    expect(PerformanceMetrics.taskCompletionData).not.toHaveBeenCalled();
  });
});

describe('AnalyticsFunnelStep', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockFunnelMetrics();
  });

  mockInnerText();

  test('renders children components', () => {
    const { getByText } = render(
      <AnalyticsFunnelStep stepNumber={1} stepNameSelector=".step-name-selector">
        <div>Child Content</div>
      </AnalyticsFunnelStep>
    );
    act(() => void jest.runAllTimers());

    const childElement = getByText('Child Content');
    expect(childElement).toBeInTheDocument();
  });

  test('calls funnelStepStart with the correct arguments when the step mounts', () => {
    const stepNumber = 2; // Must be different to mocked focussed element
    const stepNameSelector = '.step-name-selector';

    render(
      <>
        <div className="step-name-selector">My funnel step</div>

        <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
          <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
            Step Content
            <Container header={<Header>Container</Header>} />
            <Cards header={<Header>Cards</Header>} items={[]} cardDefinition={{}} />
            <Table header={<Header>Table</Header>} items={[]} columnDefinitions={[]} />
            <ExpandableSection headerText="ExpandableSection" variant="container" />
            <Modal visible={true}></Modal>
          </AnalyticsFunnelStep>
        </AnalyticsFunnel>
      </>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledWith({
      funnelInteractionId: mockedFunnelInteractionId,
      stepName: 'My funnel step',
      stepNumber,
      stepNameSelector,
      subStepAllSelector: expect.any(String),
      totalSubSteps: 4,
      subStepConfiguration: [
        {
          name: 'Container',
          number: 1,
        },
        {
          name: 'Cards',
          number: 2,
        },
        {
          name: 'Table',
          number: 3,
        },
        {
          name: 'ExpandableSection',
          number: 4,
        },
      ],
    });
  });

  test('calls funnelStepComplete with the correct arguments when the step unmounts', () => {
    const stepNumber = 1;
    const stepNameSelector = '.step-name-selector';

    const { rerender } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
          Step Content
          <Container />
          <Cards items={[]} cardDefinition={{}} />
          <Table items={[]} columnDefinitions={[]} />
          <ExpandableSection variant="container" />
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepComplete).not.toHaveBeenCalled();

    rerender(<AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1} />);
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepComplete).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelStepComplete).toHaveBeenCalledWith({
      funnelInteractionId: mockedFunnelInteractionId,
      stepNumber,
      stepNameSelector,
      subStepAllSelector: expect.any(String),
      totalSubSteps: 4,
    });
  });

  test('treats container-like tables as their own substep', () => {
    render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={1} stepNameSelector={''}>
          <Table items={[]} columnDefinitions={[]} variant="container" />
          <Table items={[]} columnDefinitions={[]} variant="stacked" />
          <Table items={[]} columnDefinitions={[]} variant="full-page" />
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledWith(
      expect.objectContaining({
        totalSubSteps: 3,
      })
    );
  });

  test('does not treat embedded tables as their own substep', () => {
    render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={1} stepNameSelector={''}>
          <Table items={[]} columnDefinitions={[]} variant="embedded" />
          <Table items={[]} columnDefinitions={[]} variant="borderless" />
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledWith(
      expect.objectContaining({
        totalSubSteps: 0,
      })
    );
  });

  test('does not treat Modals as their own substep', () => {
    render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={1} stepNameSelector={''}>
          <Modal visible={true}></Modal>
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledWith(
      expect.objectContaining({
        totalSubSteps: 0,
      })
    );
  });

  test('does not call funnelStepComplete when the funnel unmounts without submitting', () => {
    const stepNumber = 1;
    const stepNameSelector = '.step-name-selector';

    const { unmount } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
          Step Content
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    unmount();

    expect(FunnelMetrics.funnelStepComplete).not.toHaveBeenCalled();
  });

  test('calls funnelStepStart and funnelStepComplete when stepNumber changes', () => {
    const stepNumber = 1;
    const stepNameSelector = '.step-name-selector';

    const { rerender } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
          Step Content
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelStepComplete).not.toHaveBeenCalled();

    rerender(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={stepNumber + 1} stepNameSelector={stepNameSelector}>
          Step Content
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );

    expect(FunnelMetrics.funnelStepStart).toHaveBeenCalledTimes(2);
    expect(FunnelMetrics.funnelStepComplete).toHaveBeenCalledTimes(1);
  });

  test('does not call funnelStepStart when not in a AnalyticsFunnel Context', () => {
    render(
      <AnalyticsFunnelStep stepNumber={1} stepNameSelector=".step-name-selector">
        Step Content
      </AnalyticsFunnelStep>
    );
    act(() => void jest.runAllTimers());

    expect(FunnelMetrics.funnelStepStart).not.toHaveBeenCalled();
  });

  test('does not call funnetStepComplete when not in a AnalyticsFunnel Context', () => {
    const { unmount } = render(
      <AnalyticsFunnelStep stepNumber={1} stepNameSelector=".step-name-selector">
        Step Content
      </AnalyticsFunnelStep>
    );
    act(() => void jest.runAllTimers());

    unmount();
    expect(FunnelMetrics.funnelStepComplete).not.toHaveBeenCalled();
  });
});

describe('AnalyticsFunnelSubStep', () => {
  mockInnerText();
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockFunnelMetrics();
  });

  test('renders children components', () => {
    const { getByText } = render(
      <AnalyticsFunnelSubStep>
        <div>Substep Content</div>
      </AnalyticsFunnelSubStep>
    );
    act(() => void jest.runAllTimers());

    const childElement = getByText('Substep Content');
    expect(childElement).toBeInTheDocument();
  });

  test('does not call funnelSubStepStart or funnelSubStepComplete when funnelInteractionId is not present', () => {
    const { getByTestId } = render(
      <AnalyticsFunnelSubStep>
        <div data-testid="substep-content">Substep Content</div>
      </AnalyticsFunnelSubStep>
    );
    act(() => void jest.runAllTimers());

    fireEvent.focus(getByTestId('substep-content'));

    expect(FunnelMetrics.funnelSubStepStart).not.toHaveBeenCalled();
    expect(FunnelMetrics.funnelSubStepComplete).not.toHaveBeenCalled();
  });

  test('calls funnelSubStepStart with the correct arguments when the substep is focused', async () => {
    // ChildComponent is a sample component that renders a button to call funnelSubmit
    const ChildComponent = () => {
      const { subStepRef, funnelSubStepProps } = useFunnelSubStep();

      return (
        <div ref={subStepRef} {...funnelSubStepProps}>
          <input data-testid="input" />
        </div>
      );
    };
    const stepNumber = 1;
    const stepNameSelector = '.step-name-selector';

    const { getByTestId } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
          <AnalyticsFunnelSubStep>
            <ChildComponent />
          </AnalyticsFunnelSubStep>
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    getByTestId('input').focus();

    await runPendingPromises();

    expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalledWith({
      funnelInteractionId: mockedFunnelInteractionId,
      stepNumber,
      stepNameSelector,
      subStepAllSelector: expect.any(String),
      subStepSelector: expect.any(String),
      subStepNameSelector: expect.any(String),
    });
  });

  test('calls funnelSubStepComplete with the correct arguments when the substep loses focus by keyboard', async () => {
    const ChildComponent = () => {
      const { subStepRef, funnelSubStepProps } = useFunnelSubStep();

      return (
        <div ref={subStepRef} {...funnelSubStepProps}>
          <input data-testid="input" />
        </div>
      );
    };

    const stepNumber = 1;
    const stepNameSelector = '.step-name-selector';

    const { getByTestId } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
          <AnalyticsFunnelSubStep>
            <ChildComponent />
          </AnalyticsFunnelSubStep>
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    getByTestId('input').focus();

    await runPendingPromises();

    getByTestId('input').blur();

    expect(FunnelMetrics.funnelSubStepComplete).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelSubStepComplete).toHaveBeenCalledWith({
      funnelInteractionId: mockedFunnelInteractionId,
      stepNumber,
      stepNameSelector,
      subStepAllSelector: expect.any(String),
      subStepSelector: expect.any(String),
      subStepNameSelector: expect.any(String),
    });
  });

  test('calls funnelSubStepComplete with the correct arguments when the substep loses focus by mouse', async () => {
    const ChildComponent = () => {
      const { subStepRef, funnelSubStepProps } = useFunnelSubStep();

      return (
        <div ref={subStepRef} {...funnelSubStepProps}>
          <input data-testid="input" />
        </div>
      );
    };

    const stepNumber = 1;
    const stepNameSelector = '.step-name-selector';

    const { getByTestId } = render(
      <>
        <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
          <AnalyticsFunnelStep stepNumber={stepNumber} stepNameSelector={stepNameSelector}>
            <AnalyticsFunnelSubStep>
              <ChildComponent />
            </AnalyticsFunnelSubStep>
          </AnalyticsFunnelStep>
        </AnalyticsFunnel>
        <input data-testid="outside" />
      </>
    );
    act(() => void jest.runAllTimers());

    simulateUserClick(getByTestId('input'));

    await runPendingPromises();

    simulateUserClick(getByTestId('outside'));

    await runPendingPromises();

    expect(FunnelMetrics.funnelSubStepComplete).toHaveBeenCalledTimes(1);
    expect(FunnelMetrics.funnelSubStepComplete).toHaveBeenCalledWith({
      funnelInteractionId: mockedFunnelInteractionId,
      stepNumber,
      stepNameSelector,
      subStepAllSelector: expect.any(String),
      subStepSelector: expect.any(String),
      subStepNameSelector: expect.any(String),
    });
  });

  test('calls funnelSubStepStart for a Modal that starts its own funnel from inside a Table', async () => {
    const { getByTestId } = render(
      <Table
        items={[]}
        columnDefinitions={[]}
        header={
          <Modal visible={true}>
            <input data-testid="input" />
          </Modal>
        }
      />
    );
    act(() => void jest.runAllTimers());

    getByTestId('input').focus();

    await runPendingPromises();

    expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalled();
  });

  test('still treats a genuinely nested substep within the same funnel as nested', async () => {
    const { getByTestId } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={1} stepNameSelector={''}>
          <Container>
            <Container>
              <input data-testid="input" />
            </Container>
          </Container>
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());

    getByTestId('input').focus();

    await runPendingPromises();

    expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalledTimes(1);
  });

  describe('substep number', () => {
    const SubStep = ({ name }: { name: string }) => {
      const { subStepRef, funnelSubStepProps } = useFunnelSubStep();
      return (
        <div ref={subStepRef} {...funnelSubStepProps}>
          <span data-analytics-funnel-key="substep-name">{name}</span>
          <input data-testid={name} />
        </div>
      );
    };
    const Funnel = ({ showSubSteps }: { showSubSteps: boolean }) => (
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1}>
        <AnalyticsFunnelStep stepNumber={1} stepNameSelector={''}>
          {showSubSteps && (
            <>
              <AnalyticsFunnelSubStep>
                <SubStep name="first" />
              </AnalyticsFunnelSubStep>
              <AnalyticsFunnelSubStep>
                <SubStep name="second" />
              </AnalyticsFunnelSubStep>
            </>
          )}
        </AnalyticsFunnelStep>
      </AnalyticsFunnel>
    );

    async function focusSecondSubStep(getByTestId: (id: string) => HTMLElement) {
      getByTestId('second').focus();
      await act(async () => {
        jest.advanceTimersByTime(5);
        await Promise.resolve();
      });
    }

    test('is reported when a substep is focused before the step has cached its substeps', async () => {
      const { getByTestId } = render(<Funnel showSubSteps={true} />);
      // Starts the funnel (1ms timer), but stays below the 50ms after which the step caches its substeps.
      act(() => void jest.advanceTimersByTime(5));

      await focusSecondSubStep(getByTestId);

      expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalledWith(
        expect.objectContaining({ subStepName: 'second', subStepNumber: 2 })
      );
    });

    test('is reported when the step cached its substeps before they were rendered', async () => {
      const { getByTestId, rerender } = render(<Funnel showSubSteps={false} />);
      act(() => void jest.advanceTimersByTime(100));
      rerender(<Funnel showSubSteps={true} />);

      await focusSecondSubStep(getByTestId);

      expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalledWith(
        expect.objectContaining({ subStepName: 'second', subStepNumber: 2 })
      );
    });

    test('is reported on the substep complete event as well, when the step cached its substeps before they rendered', async () => {
      const { getByTestId, rerender } = render(<Funnel showSubSteps={false} />);
      act(() => void jest.advanceTimersByTime(100));
      rerender(<Funnel showSubSteps={true} />);

      await focusSecondSubStep(getByTestId);
      getByTestId('second').blur();

      expect(FunnelMetrics.funnelSubStepComplete).toHaveBeenCalledWith(
        expect.objectContaining({ subStepName: 'second', subStepNumber: 2 })
      );
    });
  });

  test('calls funnelSubStepStart for a Wizard that starts its own funnel from inside a Container', async () => {
    const { getByTestId } = render(
      <Container>
        <Wizard
          i18nStrings={{
            stepNumberLabel: stepNumber => `Step ${stepNumber}`,
            collapsedStepsLabel: (stepNumber, stepsCount) => `Step ${stepNumber} of ${stepsCount}`,
            cancelButton: 'Cancel',
            previousButton: 'Previous',
            nextButton: 'Next',
            submitButton: 'Submit',
            optional: 'optional',
          }}
          steps={[
            {
              title: 'Step 1',
              content: (
                <Container header={<Header>Substep</Header>}>
                  <input data-testid="input" />
                </Container>
              ),
            },
          ]}
        />
      </Container>
    );
    act(() => void jest.runAllTimers());

    getByTestId('input').focus();

    await runPendingPromises();

    expect(FunnelMetrics.funnelSubStepStart).toHaveBeenCalled();
  });
});

describe('emit awsui-creation-flow-done event', () => {
  const doneSpy = jest.fn();

  beforeEach(() => {
    document.addEventListener(CREATION_EDIT_FLOW_DONE_EVENT_NAME, doneSpy);
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockFunnelMetrics();
    mockPerformanceMetrics();
  });

  afterEach(() => {
    document.removeEventListener(CREATION_EDIT_FLOW_DONE_EVENT_NAME, doneSpy);
  });

  test('emit awsui-creation-flow-done event when funnelComplete', async () => {
    const ChildComponent = () => {
      const { funnelSubmit } = useFunnel();
      return <button onClick={funnelSubmit}>Submit</button>;
    };
    const { getByText } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={3}>
        <ChildComponent />
      </AnalyticsFunnel>
    );
    act(() => void jest.runAllTimers());
    fireEvent.click(getByText('Submit'));
    await waitFor(() => {
      expect(doneSpy).toHaveBeenCalled();
    });
  });

  test('does not emit awsui-creation-flow-done event when funnelCancelled', () => {
    const { unmount } = render(
      <AnalyticsFunnel funnelType="single-page" optionalStepNumbers={[]} totalFunnelSteps={1} />
    );
    act(() => void jest.runAllTimers());
    unmount();
    expect(doneSpy).not.toHaveBeenCalled();
  });
});

const simulateUserClick = (element: HTMLElement) => {
  // See https://testing-library.com/docs/guide-events/
  fireEvent.mouseDown(element);
  element.focus();
  fireEvent.mouseUp(element);
  fireEvent.click(element);
};

const runPendingPromises = async () => {
  jest.runAllTimers();
  await Promise.resolve();
};
