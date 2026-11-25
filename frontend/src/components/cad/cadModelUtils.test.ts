import { describe, expect, it } from 'vitest';
import { dataUriToArrayBuffer, detectComponentFamily } from './cadModelUtils';

describe('cadModelUtils', () => {
  it('detects hydraulic cylinder component families from Inventor part names', () => {
    expect(detectComponentFamily('Camisa_Principal_D8T')).toBe('camisa');
    expect(detectComponentFamily('Cylinder_Body_01')).toBe('camisa');
    expect(detectComponentFamily('Vástago_Cromado')).toBe('vastago');
    expect(detectComponentFamily('Piston_Rod_Assy')).toBe('vastago');
    expect(detectComponentFamily('Tapa_Posterior_Fondo')).toBe('tapa_posterior');
    expect(detectComponentFamily('Gland_Head_Front')).toBe('tapa');
    expect(detectComponentFamily('Pistón_Principal')).toBe('piston');
    expect(detectComponentFamily('Sobre-tapa_delantera')).toBe('sobretapa');
    expect(detectComponentFamily('Cuerpo_Intermedio_Etapa2')).toBe('intermedio');
    expect(detectComponentFamily('Tornillo_M12_DIN912')).toBeNull();
    expect(detectComponentFamily('')).toBeNull();
  });

  it('decodes base64 data URIs into exact ArrayBuffer bytes', () => {
    const uri = 'data:model/gltf-binary;base64,Z2xURg=='; // "glTF"
    const buf = dataUriToArrayBuffer(uri);
    const decoded = new TextDecoder().decode(new Uint8Array(buf));
    expect(decoded).toBe('glTF');
  });
});
