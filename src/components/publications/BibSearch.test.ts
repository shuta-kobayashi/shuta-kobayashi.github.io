import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { BibSearch } from './BibSearch';

afterEach(cleanup);

function renderAward(award: string, awardLinks = true) {
  return render(
    createElement(BibSearch, {
      entries: [
        {
          type: 'inproceedings',
          key: 'poster',
          fields: {
            title: 'Poster',
            award_name: 'Poster Award',
            award,
          },
        },
      ],
      awardLinks,
    }),
  );
}

describe('award tags', () => {
  it('opens an award URL as a link without an expandable block', () => {
    const { container } = renderAward('https://example.org/awards');
    const link = screen.getByRole('link', { name: 'Poster Award' });
    expect(link).toHaveAttribute('href', 'https://example.org/awards');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(container.querySelector('div.award')).toBeNull();
  });

  it('expands an award description on click', () => {
    const { container } = renderAward('Award details');
    fireEvent.click(screen.getByRole('button', { name: 'Poster Award' }));
    expect(container.querySelector('div.award')).toHaveClass('hiddenopen');
    expect(screen.getByText('Award details')).toBeInTheDocument();
  });

  it('respects the award links setting', () => {
    renderAward('https://example.org/awards', false);
    expect(screen.getByRole('button', { name: 'Poster Award' })).toBeInTheDocument();
  });

  it('does not create links for executable URL schemes', () => {
    renderAward('javascript:alert(1)');
    expect(screen.queryByRole('link', { name: 'Poster Award' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Poster Award' })).toBeInTheDocument();
  });
});
