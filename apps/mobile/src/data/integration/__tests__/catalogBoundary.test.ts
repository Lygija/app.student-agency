import { parseCatalogCandidates } from '../catalogBoundary';

const fixture = {
  code: 'example_program',
  name: 'Synthetic example',
  recruitment_status: 'recruiting',
  is_active: true,
  suggest_only_on_request: false,
};

describe('offline catalog boundary proposal', () => {
  test('normalizes slug without losing canonical code', () => {
    expect(parseCatalogCandidates([fixture])).toEqual([{
      code: 'example_program', slug: 'example-program', title: 'Synthetic example',
      status: 'recruiting', active: true, requestOnly: false, enrollmentOpen: true,
    }]);
  });
  test.each(['coming_soon', 'paused', 'closed'])('preserves %s; enrollment not open', (status) => {
    expect(parseCatalogCandidates([{ ...fixture, recruitment_status: status }])[0])
      .toMatchObject({ status, enrollmentOpen: false });
  });
  test('inactive cannot open enrollment', () => {
    expect(parseCatalogCandidates([{ ...fixture, is_active: false }])[0]?.enrollmentOpen).toBe(false);
  });
  test('request-only signal is preserved independently of recruitment', () => {
    expect(parseCatalogCandidates([{ ...fixture, suggest_only_on_request: true }])[0])
      .toMatchObject({ requestOnly: true, enrollmentOpen: true });
  });
  test('normalization collision fails the entire projection', () => {
    expect(() => parseCatalogCandidates([fixture, { ...fixture, code: 'example-program' }]))
      .toThrow('Invalid or duplicate catalog slug');
  });
  test('duplicate canonical code is rejected', () => {
    expect(() => parseCatalogCandidates([fixture, fixture])).toThrow('Invalid or duplicate catalog slug');
  });
  test.each(['waitlist', 'unknown', '', null])('unknown status %s fails closed', (status) => {
    expect(() => parseCatalogCandidates([{ ...fixture, recruitment_status: status }]))
      .toThrow('Invalid catalog projection');
  });
  test('extra internal fields are not accepted', () => {
    expect(() => parseCatalogCandidates([{ ...fixture, source_ref: 'synthetic-internal-reference' }]))
      .toThrow('Invalid catalog projection');
  });
  test('missing fields are not defaulted', () => {
    const { is_active: _ignored, ...missing } = fixture;
    expect(() => parseCatalogCandidates([missing])).toThrow('Invalid catalog projection');
  });
  test('empty successful result is not populated by demo data', () => {
    expect(parseCatalogCandidates([])).toEqual([]);
  });
  test('rejects invalid codes', () => {
    expect(() => parseCatalogCandidates([{ ...fixture, code: '../test' }])).toThrow('Invalid catalog projection');
  });
  test('rejects booleans sent as strings', () => {
    expect(() => parseCatalogCandidates([{ ...fixture, is_active: 'true' }])).toThrow('Invalid catalog projection');
  });
  test('rejects non-array payload', () => {
    expect(() => parseCatalogCandidates({ data: [fixture] })).toThrow('Invalid catalog projection');
  });
});
