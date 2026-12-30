import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotFoundPage from '../components/NotFoundPage';

describe('NotFoundPage (404)', () => {
  it('displays the requested mistyped path and navigates home cleanly', async () => {
    const user = userEvent.setup();
    const onGoHome = vi.fn();

    render(<NotFoundPage pathname="/missing-route" onGoHome={onGoHome} />);

    expect(screen.getByText(/error 404/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByText('/missing-route')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to eqovely/i }));
    expect(onGoHome).toHaveBeenCalledTimes(1);
  });
});
