import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PopupDialog } from './PopupDialog';

describe('PopupDialog', () => {
  it('renders its content and closes on Escape', () => {
    const onClose = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <PopupDialog open onClose={onClose} onKeyDown={onKeyDown} ariaLabel="Preview" paperClassName="Paper">
        <p>Popup content</p>
      </PopupDialog>
    );

    expect(screen.getByRole('dialog', { name: 'Preview' })).toBeInTheDocument();
    expect(screen.getByText('Popup content')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByText('Popup content'), { key: 'Escape' });
    expect(onKeyDown).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('renders nothing when closed', () => {
    render(
      <PopupDialog open={false} onClose={vi.fn()} ariaLabel="Preview">
        <p>Popup content</p>
      </PopupDialog>
    );

    expect(screen.queryByText('Popup content')).not.toBeInTheDocument();
  });
});
