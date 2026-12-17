import { useId, useMemo, useState } from 'react';

import type { CoauthorMap } from '../../utils/authors';
import { linkAuthors } from '../../utils/authors';
import type { BibEntry } from '../../utils/bibtex';
import {
  getAuthors,
  getBooktitleUrl,
  getBoolField,
  getCleanBibtex,
  getMonth,
  getTitle,
  getVenue,
  getYear,
} from '../../utils/bibtex';
import { BadgeSet } from './BadgeSet';
import { GoogleScholarBadge } from './GoogleScholarBadge';
import { InspireHEPBadge } from './InspireHEPBadge';

interface Labels {
  abstract?: string;
  bibtex?: string;
  arxiv?: string;
  supp?: string;
  award?: string;
  slides?: string;
  viewSlides?: string;
  closeSlides?: string;
  openSlides?: string;
  slidesViewer?: string;
  noResults?: string;
}

interface BadgeConfig {
  altmetric: boolean;
  dimensions: boolean;
  googleScholar: boolean;
  inspirehep: boolean;
}

interface Props {
  entries: BibEntry[];
  /** Show separate lists and headings for each year. */
  groupByYear?: boolean;
  /** Include the BibTeX month in the displayed date. */
  showMonth?: boolean;
  /** Open HTTP(S) award values as links instead of expanding their text. */
  awardLinks?: boolean;
  /** Link venue names when booktitle_url is provided. */
  booktitleLinks?: boolean;
  /** Expand PDF slides in a browser PDF viewer when requested. */
  embedSlides?: boolean;
  maxAuthorLimit?: number;
  showThumbnails?: boolean;
  /** Last name to underline in author lists (case-insensitive). */
  authorLastName?: string;
  authorAliases?: readonly string[];
  /** Path prefix for publication preview images (relative to public/). */
  previewDir?: string;
  /** Path prefix for publication PDFs and supplements (relative to public/). */
  pdfDir?: string;
  /** UI labels — override for non-English sites. */
  labels?: Labels;
  /** site.base value used to build links to individual publication detail pages. */
  detailBase?: string;
  /** Parsed coauthors.yml — used to link co-author names to their profiles. */
  coauthors?: CoauthorMap;
  /** google_scholar_id → citation count (from citations.yml). */
  citations?: Record<string, number>;
  /** Google Scholar user ID for badge profile links (site.socials.scholar_userid). */
  scholarUserId?: string;
  /** Badge visibility flags from site.publications.badges. */
  badges?: BadgeConfig;
}

function entryUrl(entry: BibEntry): string {
  if (entry.fields.html) return entry.fields.html;
  if (entry.fields.doi) return `https://doi.org/${entry.fields.doi}`;
  return '';
}

function PublicationEntry({
  entry,
  showMonth = false,
  awardLinks = true,
  booktitleLinks = true,
  embedSlides = false,
  maxAuthorLimit = 3,
  showThumbnails = true,
  authorLastName = '',
  authorAliases = [],
  previewDir = '/assets/img/publication_preview/',
  pdfDir = '/assets/pdf/',
  labels = {},
  detailBase,
  coauthors = {},
  citations = {},
  scholarUserId = '',
  badges,
}: {
  entry: BibEntry;
  showMonth?: boolean;
  /** Open HTTP(S) award values as links instead of expanding their text. */
  awardLinks?: boolean;
  /** Link venue names when booktitle_url is provided. */
  booktitleLinks?: boolean;
  /** Expand PDF slides in a browser PDF viewer when requested. */
  embedSlides?: boolean;
  maxAuthorLimit?: number;
  showThumbnails?: boolean;
  authorLastName?: string;
  authorAliases?: readonly string[];
  previewDir?: string;
  pdfDir?: string;
  labels?: Labels;
  detailBase?: string;
  coauthors?: CoauthorMap;
  citations?: Record<string, number>;
  scholarUserId?: string;
  badges?: BadgeConfig;
}) {
  const [abstractOpen, setAbstractOpen] = useState(false);
  const [bibtexOpen, setBibtexOpen] = useState(false);
  const [awardOpen, setAwardOpen] = useState(false);
  const [slidesOpen, setSlidesOpen] = useState(false);
  const slidesViewerId = useId();

  const abbr = entry.fields.abbr ?? '';
  const preview = entry.fields.preview ?? '';
  const title = getTitle(entry);
  const url = entryUrl(entry);
  const authorsRaw = getAuthors(entry);
  const authorList = authorsRaw ? authorsRaw.split(', ') : [];
  const venue = getVenue(entry);
  const venueUrl = booktitleLinks ? getBooktitleUrl(entry) : '';
  const year = getYear(entry);
  const month = showMonth ? getMonth(entry) : 0;
  const date = year ? (month ? `${year}-${String(month).padStart(2, '0')}` : year) : '';
  const abstract = entry.fields.abstract ?? '';
  const doi = entry.fields.doi ?? '';
  const arxiv = entry.fields.arxiv ?? '';
  const hal = entry.fields.hal ?? '';
  const pdfPath = entry.fields.pdf ?? '';
  const supp = entry.fields.supp ?? '';
  const codeUrl = entry.fields.code ?? '';
  const blog = entry.fields.blog ?? '';
  const website = entry.fields.website ?? '';
  const slides = entry.fields.slides ?? '';
  const poster = entry.fields.poster ?? '';
  const video = entry.fields.video ?? '';
  const hasAward = entry.fields.award ?? '';
  const awardName = entry.fields.award_name ?? '';
  const awardUrl = awardLinks && /^https?:\/\/\S+$/i.test(hasAward) ? hasAward : '';
  const awardLabel = awardName || labels.award || 'Awarded';
  const bibtex_show = getBoolField(entry, 'bibtex_show');
  const annotation = entry.fields.annotation ?? '';
  const additionalInfo = entry.fields.additional_info ?? '';

  // Badge fields
  const googleScholarId = entry.fields.google_scholar_id ?? '';
  const inspirehepId = entry.fields.inspirehep_id ?? '';
  const altmetricField = entry.fields.altmetric ?? '';
  const dimensionsField = entry.fields.dimensions ?? '';

  // Altmetric: explicit ID overrides DOI/arXiv lookup when value is not "true"
  const altmetricExplicitId =
    altmetricField && altmetricField !== 'true' ? altmetricField : undefined;
  const hasAltmetricSource = !!(altmetricExplicitId || doi || arxiv);

  const showAltmetric = !!(badges?.altmetric && altmetricField && hasAltmetricSource);
  const showDimensions = !!(badges?.dimensions && dimensionsField && doi);
  const showGoogleScholar = !!(badges?.googleScholar && googleScholarId && scholarUserId);
  const showInspireHEP = !!(badges?.inspirehep && inspirehepId);
  const hasBadges = showAltmetric || showDimensions || showGoogleScholar || showInspireHEP;

  // Author links with coauthor URL and self-identification
  const authorLinks = useMemo(
    () => linkAuthors(authorList, coauthors, authorLastName, authorAliases),

    [authorsRaw, authorLastName, authorAliases, coauthors],
  );
  const visibleAuthorLinks = maxAuthorLimit ? authorLinks.slice(0, maxAuthorLimit) : authorLinks;
  const hiddenCount = authorLinks.length - visibleAuthorLinks.length;

  const contentColClass = showThumbnails && (abbr || preview) ? 'col-sm-8' : 'col-sm-10';

  // Resolve asset paths — use full URL if provided, otherwise prefix with configured dir
  const previewSrc = preview.includes('://') ? preview : `${previewDir}${preview}`;
  const pdfHref = pdfPath.startsWith('http') ? pdfPath : `${pdfDir}${pdfPath}`;
  const suppHref = supp.startsWith('http') ? supp : `${pdfDir}${supp}`;
  const slidesHref =
    /^(https?:)?\/\//i.test(slides) || slides.startsWith('/') ? slides : `${pdfDir}${slides}`;
  const canEmbedSlides = embedSlides && /\.pdf(?:[?#]|$)/i.test(slidesHref);
  const posterHref = poster.startsWith('http') ? poster : `${pdfDir}${poster}`;

  const scholarCount = googleScholarId ? citations[googleScholarId] : undefined;

  return (
    <li>
      <div className="row">
        {/* Left column: abbr badge + thumbnail */}
        {showThumbnails && (abbr || preview) && (
          <div className="col col-sm-2 abbr">
            {abbr && <abbr className="badge w-100 rounded">{abbr}</abbr>}
            {preview && (
              <img
                className="preview z-depth-1 rounded"
                src={previewSrc}
                alt={preview}
                loading="lazy"
              />
            )}
          </div>
        )}

        {/* Right column: content */}
        <div id={entry.key} className={contentColClass}>
          {/* Title — links to internal detail page when available, otherwise to external URL */}
          <div className="title">
            {detailBase !== undefined ? (
              <a href={`${detailBase}/publications/${entry.key}/`}>{title}</a>
            ) : url ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {title}
              </a>
            ) : (
              title
            )}
          </div>

          {/* Authors with coauthor links and self-identification */}
          {authorLinks.length > 0 && (
            <div className="author">
              {visibleAuthorLinks.map((al, i) => {
                const isLast = i === visibleAuthorLinks.length - 1 && hiddenCount === 0;
                const nameEl = al.isSelf ? (
                  <span className="self-author">{al.name}</span>
                ) : (
                  <>{al.name}</>
                );
                return (
                  <span key={i}>
                    {al.url ? (
                      <a href={al.url} target="_blank" rel="noopener noreferrer">
                        {nameEl}
                      </a>
                    ) : (
                      nameEl
                    )}
                    {!isLast && ', '}
                  </span>
                );
              })}
              {hiddenCount > 0 && (
                <span>
                  , and {hiddenCount} more author{hiddenCount > 1 ? 's' : ''}
                </span>
              )}
              {/* Annotation tooltip — info icon with hover text */}
              {annotation && (
                <span
                  title={annotation}
                  aria-label={annotation}
                  data-tooltip={annotation}
                  style={{ cursor: 'help', marginLeft: '0.3rem', opacity: 0.65, fontSize: '0.9em' }}
                >
                  ⓘ
                </span>
              )}
            </div>
          )}

          {/* Venue + date + additional_info */}
          {(venue || year) && (
            <div className="periodical">
              {venue && (
                <em>
                  {venueUrl ? (
                    <a href={venueUrl} target="_blank" rel="noopener noreferrer">
                      {venue}
                    </a>
                  ) : (
                    venue
                  )}
                </em>
              )}
              {venue && year ? ', ' : ''}
              {date}
              {additionalInfo && <span style={{ marginLeft: '0.25rem' }}> · {additionalInfo}</span>}
            </div>
          )}

          {/* Link buttons */}
          <div className="links">
            {hasAward &&
              (awardUrl ? (
                <a
                  className="award btn btn-sm z-depth-0"
                  href={awardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {awardLabel}
                </a>
              ) : (
                <button
                  className="award btn btn-sm z-depth-0"
                  onClick={() => setAwardOpen(!awardOpen)}
                  style={{ cursor: 'pointer', background: 'none' }}
                >
                  {awardLabel}
                </button>
              ))}
            {abstract && (
              <button
                className="abstract btn btn-sm z-depth-0"
                onClick={() => setAbstractOpen(!abstractOpen)}
                style={{ cursor: 'pointer', background: 'none' }}
              >
                {labels.abstract ?? 'Abs'}
              </button>
            )}
            {doi && (
              <a
                href={`https://doi.org/${doi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                DOI
              </a>
            )}
            {arxiv && (
              <a
                href={`https://arxiv.org/abs/${arxiv}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                {labels.arxiv ?? 'arXiv'}
              </a>
            )}
            {hal && (
              <a
                href={`https://hal.science/${hal}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                HAL
              </a>
            )}
            {bibtex_show && (
              <button
                className="bibtex btn btn-sm z-depth-0"
                onClick={() => setBibtexOpen(!bibtexOpen)}
                style={{ cursor: 'pointer', background: 'none' }}
              >
                {labels.bibtex ?? 'Bib'}
              </button>
            )}
            {entry.fields.html && (
              <a
                href={entry.fields.html}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                HTML
              </a>
            )}
            {pdfPath && (
              <a
                href={pdfHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                PDF
              </a>
            )}
            {supp && (
              <a
                href={suppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                {labels.supp ?? 'Supp'}
              </a>
            )}
            {slides &&
              (canEmbedSlides ? (
                <button
                  type="button"
                  className="btn btn-sm z-depth-0"
                  aria-expanded={slidesOpen}
                  aria-controls={slidesViewerId}
                  onClick={() => setSlidesOpen((open) => !open)}
                >
                  {slidesOpen ? labels.closeSlides : labels.viewSlides}
                </button>
              ) : (
                <a
                  href={slidesHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm z-depth-0"
                >
                  {labels.slides ?? 'Slides'}
                </a>
              ))}
            {poster && (
              <a
                href={posterHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                Poster
              </a>
            )}
            {video && (
              <a
                href={video}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                Video
              </a>
            )}
            {codeUrl && (
              <a
                href={codeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                Code
              </a>
            )}
            {blog && (
              <a
                href={blog}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                Blog
              </a>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm z-depth-0"
              >
                Website
              </a>
            )}
          </div>

          {/* Metric badges row */}
          {hasBadges && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
                marginTop: '0.4rem',
              }}
            >
              <BadgeSet
                doi={doi || undefined}
                arxiv={arxiv || undefined}
                altmetricId={altmetricExplicitId}
                showAltmetric={showAltmetric}
                showDimensions={showDimensions}
              />
              {showGoogleScholar && (
                <GoogleScholarBadge
                  scholarUserId={scholarUserId}
                  googleScholarId={googleScholarId}
                  count={scholarCount}
                />
              )}
              {showInspireHEP && <InspireHEPBadge inspirehepId={inspirehepId} />}
            </div>
          )}

          {canEmbedSlides && (
            <div id={slidesViewerId} className="slides-preview" hidden={!slidesOpen}>
              {slidesOpen && (
                <>
                  <a href={slidesHref} target="_blank" rel="noopener noreferrer">
                    {labels.openSlides}
                  </a>
                  <iframe
                    src={slidesHref}
                    title={`${labels.slidesViewer}: ${title}`}
                    allowFullScreen
                  />
                </>
              )}
            </div>
          )}

          {/* Award hidden block */}
          {hasAward && !awardUrl && (
            <div className={`award hidden${awardOpen ? 'open' : ''}`}>
              <p>{hasAward}</p>
            </div>
          )}

          {/* Abstract hidden block */}
          {abstract && (
            <div className={`abstract hidden${abstractOpen ? 'open' : ''}`}>
              <p>{abstract}</p>
            </div>
          )}

          {/* BibTeX hidden block — internal fields filtered out */}
          {bibtex_show && (
            <div className={`bibtex hidden${bibtexOpen ? 'open' : ''}`}>
              <pre>{getCleanBibtex(entry)}</pre>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export function BibSearch({
  entries,
  groupByYear = true,
  showMonth = false,
  awardLinks = true,
  booktitleLinks = true,
  embedSlides = false,
  maxAuthorLimit = 3,
  showThumbnails = true,
  authorLastName = '',
  authorAliases = [],
  previewDir = '/assets/img/publication_preview/',
  pdfDir = '/assets/pdf/',
  labels = {},
  detailBase,
  coauthors = {},
  citations = {},
  scholarUserId = '',
  badges,
}: Props) {
  const byYear = useMemo(() => {
    const map = new Map<number, BibEntry[]>();
    for (const entry of entries) {
      const year = getYear(entry);
      if (!map.has(year)) map.set(year, []);
      map.get(year)!.push(entry);
    }
    return map;
  }, [entries]);

  const groups = groupByYear
    ? [...byYear.keys()]
        .sort((a, b) => b - a)
        .map((year) => ({
          key: String(year),
          year,
          entries: byYear.get(year)!,
        }))
    : [{ key: 'all', year: undefined, entries }];

  return (
    <div className="publications">
      {entries.length === 0 ? (
        <p style={{ color: 'var(--global-text-color-light)' }}>
          {labels.noResults ?? 'No publications to display.'}
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.key}>
            {group.year !== undefined && <h2 className="year">{group.year}</h2>}
            <ol className="bibliography">
              {group.entries.map((entry) => (
                <PublicationEntry
                  key={entry.key}
                  entry={entry}
                  showMonth={showMonth}
                  awardLinks={awardLinks}
                  booktitleLinks={booktitleLinks}
                  embedSlides={embedSlides}
                  maxAuthorLimit={maxAuthorLimit}
                  showThumbnails={showThumbnails}
                  authorLastName={authorLastName}
                  authorAliases={authorAliases}
                  previewDir={previewDir}
                  pdfDir={pdfDir}
                  labels={labels}
                  detailBase={detailBase}
                  coauthors={coauthors}
                  citations={citations}
                  scholarUserId={scholarUserId}
                  badges={badges}
                />
              ))}
            </ol>
          </div>
        ))
      )}
    </div>
  );
}

export default BibSearch;
