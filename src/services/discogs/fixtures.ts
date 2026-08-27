import type { DiscogsRelease } from './types';

export const MOCK_DISCOVERY_RELEASE_ID = '123456';
export const MOCK_LISTING_ID = 'discogs-listing-0001';
export const MOCK_LISTING_URL = `https://www.discogs.com/sell/item/${MOCK_LISTING_ID}`;

export const MOCK_RELEASES: DiscogsRelease[] = [
  {
    id: MOCK_DISCOVERY_RELEASE_ID,
    masterId: '20362',
    title: 'Discovery',
    artist: 'Daft Punk',
    year: 2001,
    country: 'France',
    format: '2xLP',
    label: 'Virgin',
    catalogNumber: 'V 2940',
    barcode: '724384960511',
    resourceUrl: `https://www.discogs.com/release/${MOCK_DISCOVERY_RELEASE_ID}`,
    description: 'French vinyl pressing of Discovery.',
    tracklist: ['One More Time', 'Aerodynamic', 'Digital Love', 'Harder, Better, Faster, Stronger'],
  },
  {
    id: '249504',
    masterId: '56151',
    title: 'Random Access Memories',
    artist: 'Daft Punk',
    year: 2013,
    country: 'Europe',
    format: '2xLP',
    label: 'Columbia',
    catalogNumber: '88883716861',
    barcode: '888837168619',
    resourceUrl: 'https://www.discogs.com/release/249504',
    description: 'European pressing of Random Access Memories.',
    tracklist: ['Give Life Back to Music', 'Get Lucky'],
  },
  {
    id: '111222',
    masterId: '11819',
    title: 'Cross',
    artist: 'Justice',
    year: 2007,
    country: 'France',
    format: '2xLP',
    label: 'Ed Banger Records',
    catalogNumber: 'BEC5772117',
    resourceUrl: 'https://www.discogs.com/release/111222',
    description: 'French pressing of Cross.',
    tracklist: ['Genesis', 'D.A.N.C.E.'],
  },
];
