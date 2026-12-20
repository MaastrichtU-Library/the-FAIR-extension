import { describe, expect, it } from 'vitest';
import { cleanDoi, findDois, type PageData } from '../src/lib/doi.js';

const page = (p: Partial<PageData>): PageData => ({ url: '', title: '', meta: [], jsonld: [], links: [], text: '', ...p });

describe('cleanDoi', () => {
  it('strips resolvers and prefixes', () => {
    expect(cleanDoi('https://doi.org/10.1038/sdata.2016.18')).toBe('10.1038/sdata.2016.18');
    expect(cleanDoi('http://dx.doi.org/10.1038/sdata.2016.18')).toBe('10.1038/sdata.2016.18');
    expect(cleanDoi('doi: 10.5281/zenodo.1486394')).toBe('10.5281/zenodo.1486394');
  });

  it('drops sentence punctuation but keeps brackets that belong to the DOI', () => {
    expect(cleanDoi('10.5281/zenodo.1486394.')).toBe('10.5281/zenodo.1486394');
    expect(cleanDoi('10.5281/zenodo.1486394),')).toBe('10.5281/zenodo.1486394');
    expect(cleanDoi('10.1016/0021-9991(80)90090-4')).toBe('10.1016/0021-9991(80)90090-4');
  });

  it('rejects things that are not DOIs', () => {
    expect(cleanDoi('10.12/abc')).toBeNull();
    expect(cleanDoi('hello')).toBeNull();
  });
});

describe('findDois', () => {
  it('puts the landing DOI first and dedupes case-insensitively', () => {
    const found = findDois(
      page({
        meta: ['10.1594/PANGAEA.908011'],
        text: 'See 10.1038/sdata.2016.18 and doi:10.1594/pangaea.908011.',
      }),
    );
    expect(found).toEqual([
      { doi: '10.1594/PANGAEA.908011', landing: true },
      { doi: '10.1038/sdata.2016.18', landing: false },
    ]);
  });

  it('reads DOIs from JSON-LD and Dataverse style URLs', () => {
    expect(findDois(page({ jsonld: ['{"@id":"https://doi.org/10.5281/zenodo.1486394"}'] }))[0]?.doi).toBe(
      '10.5281/zenodo.1486394',
    );
    expect(
      findDois(page({ url: 'https://dataverse.nl/dataset.xhtml?persistentId=doi:10.34894/Q80QUE&version=1.0' }))[0],
    ).toEqual({ doi: '10.34894/Q80QUE', landing: true });
  });

  it('ignores broken JSON-LD and finds nothing on plain pages', () => {
    expect(findDois(page({ jsonld: ['{oops'], text: 'no identifiers here' }))).toEqual([]);
  });
});
