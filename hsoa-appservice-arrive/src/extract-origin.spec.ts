import { extractOrigin } from './utils/extract-origin';

describe('extractOrigin', () => {
  it('should return origin from clean URL', () => {
    expect(extractOrigin('https://app.arrivehome.net')).toBe(
      'https://app.arrivehome.net',
    );
  });

  it('should strip trailing slash', () => {
    expect(extractOrigin('https://app.arrivehome.net/')).toBe(
      'https://app.arrivehome.net',
    );
  });

  it('should strip path', () => {
    expect(extractOrigin('https://app.arrivehome.net/some/path')).toBe(
      'https://app.arrivehome.net',
    );
  });

  it('should preserve port if present', () => {
    expect(extractOrigin('http://localhost:3000/')).toBe(
      'http://localhost:3000',
    );
  });

  it('should preserve port with path', () => {
    expect(extractOrigin('http://localhost:5173/agent/')).toBe(
      'http://localhost:5173',
    );
  });

  it('should handle URL with query string', () => {
    expect(extractOrigin('https://app.arrivehome.net?foo=bar')).toBe(
      'https://app.arrivehome.net',
    );
  });

  it('should handle invalid URL by stripping trailing slashes', () => {
    expect(extractOrigin('not-a-valid-url///')).toBe('not-a-valid-url');
  });
});
