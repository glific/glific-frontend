import { fireEvent, render, screen } from '@testing-library/react';

import { WhatsAppFormResponse } from './WhatsAppFormResponse';

const signedUrl = 'https://storage.googleapis.com/org-media/whatsapp_forms/1/1-photo.jpg?X-Goog-Signature=signed';

const renderResponse = (response: object) => {
  render(<WhatsAppFormResponse rawResponse={JSON.stringify(response)} />);
  fireEvent.click(screen.getByText('View Response'));
};

describe('<WhatsAppFormResponse />', () => {
  test('uploaded files open through their links', () => {
    renderResponse({
      name: 'Asha',
      photo: [{ id: '1', mime_type: 'image/jpeg', file_name: 'photo.jpg', gcs_url: signedUrl }],
    });

    expect(screen.getByText('Asha')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'photo.jpg' });
    expect(link).toHaveAttribute('href', signedUrl);
    expect(link).toHaveAttribute('target', '_blank');
  });

  test('a file without a name shows its link', () => {
    renderResponse({ document: [{ gcs_url: signedUrl }] });

    expect(screen.getByRole('link', { name: signedUrl })).toHaveAttribute('href', signedUrl);
  });

  test('other lists are shown as text', () => {
    renderResponse({ choices: ['a', 'b'] });

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText(/"a"/)).toBeInTheDocument();
  });
});
