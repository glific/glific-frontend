import { render, screen } from '@testing-library/react';

import { PreviewMedia } from './PreviewMedia';

describe('PreviewMedia', () => {
  const stored = 'https://storage.googleapis.com/org-bucket/uploads/a.png';
  const signed = `${stored}?X-Goog-Signature=abc`;

  test('shows the signed display URL rather than the stored source URL', () => {
    render(<PreviewMedia media={{ url: signed, sourceUrl: stored, caption: 'Header' }} type="IMAGE" />);

    expect(screen.getByAltText('Header')).toHaveAttribute('src', signed);
  });

  test('falls back to the source URL when no display URL is present', () => {
    render(<PreviewMedia media={{ sourceUrl: stored, caption: 'Header' }} type="IMAGE" />);

    expect(screen.getByAltText('Header')).toHaveAttribute('src', stored);
  });

  test('renders nothing without any media URL', () => {
    const { container } = render(<PreviewMedia media={{ caption: 'Header' }} type="IMAGE" />);

    expect(container).toBeEmptyDOMElement();
  });
});
