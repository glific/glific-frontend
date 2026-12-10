import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ShareMenu } from './ShareMenu';

vi.mock('i18next', () => ({ t: (str: string) => str }));

const renderMenu = (onParentKeyDown = vi.fn()) => {
  const options = ['LinkedIn', 'WhatsApp', 'Download image'].map((label) => ({
    id: label,
    label,
    icon: null,
    onSelect: vi.fn(),
  }));
  render(
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div onKeyDown={onParentKeyDown}>
      <ShareMenu options={options} />
      <button type="button">Elsewhere</button>
    </div>
  );
  return { options, onParentKeyDown, button: screen.getByRole('button', { name: 'Share' }) };
};

describe('<ShareMenu />', () => {
  it('is a real button that announces its menu', () => {
    const { button } = renderMenu();

    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Share' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'LinkedIn' })).toHaveFocus();
  });

  it('moves between options with the keyboard without changing the slide', () => {
    const { button, onParentKeyDown } = renderMenu();
    fireEvent.click(button);
    const menu = screen.getByRole('menu');

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'WhatsApp' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowRight' });
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'LinkedIn' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(screen.getByRole('menuitem', { name: 'Download image' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(screen.getByRole('menuitem', { name: 'LinkedIn' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'End' });
    fireEvent.keyDown(menu, { key: 'ArrowLeft' });
    expect(screen.getByRole('menuitem', { name: 'WhatsApp' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'a' });
    expect(onParentKeyDown).not.toHaveBeenCalled();

    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('closes on Tab and when focus leaves', () => {
    const { button } = renderMenu();
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();

    fireEvent.click(button);
    fireEvent.blur(screen.getByRole('menuitem', { name: 'LinkedIn' }), {
      relatedTarget: screen.getByRole('button', { name: 'Elsewhere' }),
    });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('runs the chosen option and closes', () => {
    const { button, options } = renderMenu();
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('menuitem', { name: 'WhatsApp' }));

    expect(options[1].onSelect).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
