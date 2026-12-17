import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { BibSearch } from './BibSearch';

afterEach(cleanup);

describe('booktitle links', () => {
  it.each([true, false])('respects booktitleLinks=%s', (booktitleLinks) => {
    render(
      createElement(BibSearch, {
        entries: [
          {
            type: 'inproceedings',
            key: 'seminar',
            fields: {
              title: 'Talk',
              booktitle: 'Seminar',
              booktitle_url: 'https://example.org/event',
            },
          },
        ],
        booktitleLinks,
      }),
    );
    const link = screen.queryByRole('link', { name: 'Seminar' });
    if (booktitleLinks) {
      expect(link).toHaveAttribute('href', 'https://example.org/event');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    } else {
      expect(link).toBeNull();
      expect(screen.getByText('Seminar')).toBeInTheDocument();
    }
  });
});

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

const slideLabels = {
  viewSlides: 'スライドを見る（PDF）',
  closeSlides: 'スライドを閉じる',
  openSlides: 'PDFを別タブで開く',
  slidesViewer: 'スライドPDFビューアー',
  slides: 'スライド',
};

function renderSlides(slides: string, embedSlides = true) {
  return render(
    createElement(BibSearch, {
      entries: [{ type: 'inproceedings', key: 'seminar', fields: { title: 'Seminar', slides } }],
      embedSlides,
      pdfDir: '/portfolio/assets/pdf/',
      labels: slideLabels,
    }),
  );
}

describe('inline PDF slides', () => {
  it('loads the PDF only when expanded and removes it when closed', () => {
    const { container } = renderSlides('seminar.pdf');
    const button = screen.getByRole('button', { name: slideLabels.viewSlides });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('iframe')).toBeNull();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const panel = document.getElementById(button.getAttribute('aria-controls')!);
    expect(panel).not.toHaveAttribute('hidden');
    const frame = screen.getByTitle('スライドPDFビューアー: Seminar');
    expect(frame).toHaveAttribute('src', '/portfolio/assets/pdf/seminar.pdf');
    expect(panel).toContainElement(frame);
    expect(screen.getByRole('link', { name: slideLabels.openSlides })).toHaveAttribute(
      'href',
      '/portfolio/assets/pdf/seminar.pdf',
    );
    fireEvent.click(screen.getByRole('button', { name: slideLabels.closeSlides }));
    expect(container.querySelector('iframe')).toBeNull();
    expect(panel).toHaveAttribute('hidden');
  });

  it('supports external PDF URLs with query strings and fragments', () => {
    const url = 'https://example.org/slides.PDF?download=0#page=2';
    renderSlides(url);
    fireEvent.click(screen.getByRole('button', { name: slideLabels.viewSlides }));
    expect(screen.getByTitle('スライドPDFビューアー: Seminar')).toHaveAttribute('src', url);
  });

  it('keeps non-PDF slides as direct links', () => {
    renderSlides('https://example.org/slides');
    expect(screen.getByRole('link', { name: slideLabels.slides })).toHaveAttribute(
      'href',
      'https://example.org/slides',
    );
    expect(screen.queryByRole('button', { name: slideLabels.viewSlides })).toBeNull();
  });

  it('keeps PDF slides as direct links when embedding is disabled', () => {
    renderSlides('seminar.pdf', false);
    expect(screen.getByRole('link', { name: slideLabels.slides })).toHaveAttribute(
      'href',
      '/portfolio/assets/pdf/seminar.pdf',
    );
    expect(screen.queryByRole('button', { name: slideLabels.viewSlides })).toBeNull();
  });
});
