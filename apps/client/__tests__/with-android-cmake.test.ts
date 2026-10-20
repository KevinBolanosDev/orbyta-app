// El plugin es CommonJS (lo carga `expo prebuild` con require). El cliente no usa los tipos de
// Node: fs, os y path se piden a Jest con el tipo mínimo que hace falta.
interface CmakePlugin {
  resolveCmakeDir: (env: Record<string, string | undefined>) => string | null;
  withCmakeDir: (current: string, cmakeDir: string) => string;
}

const { resolveCmakeDir, withCmakeDir } = jest.requireActual<CmakePlugin>(
  '../plugins/with-android-cmake.js',
);
const fs = jest.requireActual<{
  mkdtempSync: (prefix: string) => string;
  mkdirSync: (path: string, options: { recursive: true }) => void;
  rmSync: (path: string, options: { recursive: true; force: true }) => void;
}>('fs');
const { tmpdir } = jest.requireActual<{ tmpdir: () => string }>('os');
const { join } = jest.requireActual<{ join: (...parts: string[]) => string }>('path');

describe('with-android-cmake config plugin', () => {
  let sdk = '';

  beforeAll(() => {
    sdk = fs.mkdtempSync(join(tmpdir(), 'android-sdk-'));
    fs.mkdirSync(join(sdk, 'cmake', '3.31.6'), { recursive: true });
  });

  afterAll(() => {
    fs.rmSync(sdk, { recursive: true, force: true });
  });

  it('finds the pinned CMake inside the Android SDK', () => {
    expect(resolveCmakeDir({ ANDROID_HOME: sdk })).toMatch(/3\.31\.6$/);
    expect(resolveCmakeDir({ ANDROID_SDK_ROOT: sdk })).toMatch(/3\.31\.6$/);
  });

  it('prefers an explicit ANDROID_CMAKE_DIR', () => {
    const custom = join(sdk, 'cmake', '3.31.6');
    expect(resolveCmakeDir({ ANDROID_CMAKE_DIR: custom, ANDROID_HOME: '/nowhere' })).toMatch(
      /3\.31\.6$/,
    );
  });

  it('does nothing when that CMake is not installed', () => {
    expect(resolveCmakeDir({ ANDROID_HOME: join(sdk, 'missing') })).toBeNull();
    expect(resolveCmakeDir({})).toBeNull();
  });

  it('adds or replaces cmake.dir with forward slashes and keeps the other lines', () => {
    const current = 'sdk.dir=C\\:/sdk\r\ncmake.dir=old\n';
    expect(withCmakeDir(current, 'C:\\develop\\Sdk\\cmake\\3.31.6')).toBe(
      'sdk.dir=C\\:/sdk\ncmake.dir=C:/develop/Sdk/cmake/3.31.6\n',
    );
    expect(withCmakeDir('', '/opt/cmake')).toBe('cmake.dir=/opt/cmake\n');
  });
});
