import { browserFromUserAgent } from './this-device';

describe('this device', () => {
  it('names the browser from the user agent', () => {
    const chrome =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';
    expect(browserFromUserAgent(chrome)).toBe('Chrome');
    expect(browserFromUserAgent(`${chrome} Edg/141.0.0.0`)).toBe('Edge');
    expect(
      browserFromUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      ),
    ).toBe('Safari');
    expect(
      browserFromUserAgent(
        'Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0',
      ),
    ).toBe('Firefox');
    expect(browserFromUserAgent('curl/8.0')).toBeNull();
  });
});
