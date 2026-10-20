import { BrandMark, ModuleIcon, type ModuleId } from '@repo/ui';

interface ModuleGlyphProps {
  /** Un módulo o `hub`: el Hub lleva el logo (BR01 `dots`) y cada módulo su ícono (BR02). */
  id: ModuleId | 'hub';
  size: number;
  /** Módulo actual: BR02 `active` (M22: crece y suma el halo de su color). */
  active?: boolean;
}

/**
 * Símbolo de un destino del conmutador, el header y el riel. Es decorativo: el nombre accesible lo
 * da el texto o la etiqueta de quien lo usa. Con `size` entre 32 y 95 el logo se dibuja con puntos.
 */
export function ModuleGlyph({ id, size, active = false }: ModuleGlyphProps) {
  if (id === 'hub') return <BrandMark size={size} variant="dots" entrance={false} />;
  return <ModuleIcon moduleId={id} size={size} state={active ? 'active' : 'default'} />;
}
