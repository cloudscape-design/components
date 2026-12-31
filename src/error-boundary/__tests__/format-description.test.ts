// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
import { ReactNode } from 'react';
import IntlMessageFormat from 'intl-messageformat';

import { formatDescription } from '../../../lib/components/error-boundary/format-description';

const formatted = [
  'Try again.',
  '<Feedback>Share feedback</Feedback>',
  'Try again, <Feedback>share feedback</Feedback>.',
  'Try again, <Feedback></Feedback>.',
  'Try again, <Feedback >share feedback</Feedback >.',
  '<Feedback>one</Feedback> and <Feedback>two</Feedback>',
  '<Feedback>outer <Feedback>inner</Feedback></Feedback>',
  'Try again, <Feedback/>.',
  'Try again, <Link />.',
  '{hasFeedback, select, true {Try again, <Feedback>share feedback</Feedback>.} other {Try again.}}',
  '{hasFeedback,select,true{yes}false{no}other{unknown}}',
  '{hasFeedback, select, other {}}',
  '{hasFeedback, select, true {{hasFeedback, select, true {nested} other {a}}} other {b}}',
  '<Feedback>{hasFeedback, select, true {yes} other {no}}</Feedback>',
  'Before {hasFeedback, select, true {yes} other {no}} after',
  "It's broken.",
  "It''s broken.",
  "'<Feedback>' isn''t a tag, '{hasFeedback}' isn''t an argument.",
  "'{It''s quoted}'",
  "Unterminated '{quote",
  'Closing } brace',
  'a < b > c, <3 & #1 | 2',
  'Actualisez la page\u00a0! 再試行してください。\nمرة أخرى',
];

const rejected = [
  'Try {name}.',
  'Try {hasFeedback',
  'Try {}.',
  'Try <Link>again</Link>.',
  'Try <Feedback>again.',
  'Try again</Feedback>.',
  'Try <Feedback>again</Link>.',
  'Try <Feedback href="#">again</Feedback>.',
  '<Feedback>a } b</Feedback>',
  '{name, select, other {a}}',
  '{hasFeedback, select}',
  '{hasFeedback, select, true {a}}',
  '{hasFeedback, select, true {a} true {b} other {c}}',
  '{hasFeedback, select, true {a} other {b}',
  '{hasFeedback, select, true {<Feedback>a} other {b}}',
];

const args = (hasFeedback: boolean) => ({
  hasFeedback,
  Feedback: (chunks: ReactNode[]) => ({ feedback: chunks }) as unknown as ReactNode,
});

// The fallback used intl-messageformat for these strings before, so it defines the expected output.
describe.each([true, false])('matches intl-messageformat with hasFeedback=%s', hasFeedback => {
  test.each(formatted)('formats %j', message => {
    const expected = new IntlMessageFormat(message).format(args(hasFeedback));
    expect(formatDescription(message, args(hasFeedback))).toEqual(expected);
  });

  test.each(rejected)('rejects %j', message => {
    expect(() => new IntlMessageFormat(message).format(args(hasFeedback))).toThrow();
    expect(() => formatDescription(message, args(hasFeedback))).toThrow();
  });
});
