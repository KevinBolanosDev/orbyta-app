// Config plugin de Expo: fija CMake 3.31.6 en android/local.properties al hacer `expo prebuild`.
// En Windows el ninja de CMake 3.22.1 (1.10.2) no abre rutas de más de 260 caracteres y los módulos
// nativos de React Native fallan al compilar; CMake 3.31.6 trae ninja 1.12.1, que sí las abre
// (docs/comandos.md §5). Antes había que escribir `cmake.dir` a mano y `prebuild --clean` lo borraba.
// Si esa versión no está instalada (CI, EAS, otra máquina) no hace nada.
const fs = require('node:fs');
const path = require('node:path');

const { withDangerousMod } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';

/**
 * Carpeta de CMake a usar: la de `ANDROID_CMAKE_DIR` o la versión fijada dentro del SDK. Devuelve la
 * ruta con las mayúsculas reales del disco (Windows ignora mayúsculas, CMake no siempre).
 * @param {NodeJS.ProcessEnv} env
 * @returns {string | null}
 */
function resolveCmakeDir(env) {
  const sdk = env.ANDROID_HOME ?? env.ANDROID_SDK_ROOT;
  const candidate =
    env.ANDROID_CMAKE_DIR ?? (sdk ? path.join(sdk, 'cmake', CMAKE_VERSION) : undefined);
  if (!candidate || !fs.existsSync(candidate)) return null;
  return fs.realpathSync.native(candidate);
}

/**
 * Agrega o reemplaza `cmake.dir` sin tocar las demás líneas (por ejemplo `sdk.dir`).
 * Las barras van hacia adelante: en un .properties las invertidas se pierden.
 * @param {string} current
 * @param {string} cmakeDir
 * @returns {string}
 */
function withCmakeDir(current, cmakeDir) {
  const lines = current.split(/\r?\n/).filter((line) => line && !line.startsWith('cmake.dir='));
  lines.push(`cmake.dir=${cmakeDir.replaceAll('\\', '/')}`);
  return `${lines.join('\n')}\n`;
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
function withAndroidCmake(config) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const cmakeDir = resolveCmakeDir(process.env);
      if (cmakeDir) {
        const file = path.join(modConfig.modRequest.platformProjectRoot, 'local.properties');
        const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
        fs.writeFileSync(file, withCmakeDir(current, cmakeDir));
      }
      return modConfig;
    },
  ]);
}

module.exports = withAndroidCmake;
module.exports.resolveCmakeDir = resolveCmakeDir;
module.exports.withCmakeDir = withCmakeDir;
