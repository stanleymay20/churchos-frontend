import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { Guard } from './components/Guard';
import { MemoryRouter } from 'react-router';
import { Quiz } from './components/Quiz';
import { tabernacle } from './learning/tabernacle';

const open = (path: string) => { window.history.pushState({}, '', path); render(<App />); };
test('home offers the working modules and shows no invented person', async () => {
  open('/');
  expect(screen.getByRole('link', { name: 'Enter the scene' })).toHaveAttribute('href', '/holy-land/tabernacle');
  expect(screen.getAllByRole('link', { name: 'Holy Land' }).length).toBeGreaterThan(0);
  expect(document.body).not.toHaveTextContent(/Prophet Sarah|Nation Seer/);
});
test('without a server, ministry tools say so', async () => {
  open('/dashboard');
  expect(await screen.findByText('Not connected yet')).toBeInTheDocument();
});
test('unknown addresses get a way back', async () => {
  open('/nowhere'); expect(await screen.findByText('Page not found')).toBeInTheDocument();
});
test('the guard never renders its content without permission', () => {
  render(<MemoryRouter><Guard permission="manage_users"><p>secret</p></Guard></MemoryRouter>);
  expect(screen.queryByText('secret')).toBeNull();
});
test('quiz explains answers and names passages to revisit', () => {
  render(<Quiz questions={tabernacle.questions} />);
  tabernacle.questions.forEach((q, i) => fireEvent.click(screen.getByText(q.options[i === 0 ? (q.answer + 1) % q.options.length : q.answer])));
  expect(screen.getByRole('status')).toHaveTextContent(`Worth another look: ${tabernacle.questions[0].reference}`);
  expect(screen.getByRole('status')).toHaveTextContent('not a measure of faith');
});
