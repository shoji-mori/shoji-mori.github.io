// The telescopes' beams (the look panel's switch, off at first; the owner's request of 2026-12-10, a beam's smearing for each
// wavelength): an observed look as a telescope resolves it, its picture convolved with a round Gaussian of the beam's full width at
// half maximum, for a disk at the distance of the Taurus clouds, 140 pc, where an arcsecond is 140 au (renderer.js beamPass). Each
// look takes the resolution of an instrument that has imaged disks in its light:
//   - visible light (the look's scattered starlight; its note names the near-infrared too): VLT/SPHERE at 1.6 um, 0.04" (the 8.2 m
//     telescope's diffraction limit there, 1.03 lambda / D = 0.041", the core its adaptive optics give in the H band);
//   - the mid-infrared: JWST/MIRI at 10 um (F1000W), 0.33" (the point spread function's FWHM measured in flight, 0.328": Dicken et
//     al. 2024, arXiv:2403.16686, its table 2; the 6.5 m mirror's diffraction limit, 0.327");
//   - the millimetre: ALMA at 1.25 mm, 0.035" (DSHARP: Andrews et al. 2018, ApJL 869, L41, arXiv:1812.04040: 0.035", 5 au);
//   - the gas line: ALMA at 1.3 mm, 0.15" (MAPS: the circularized beam of its band 6 line images, Czekala et al. 2021, ApJS 257, 2,
//     arXiv:2109.06188).
// The beam is round, as these images' restoring beams are made; the light from beyond the picture's edges is not drawn into it.

export const DIST_PC = 140;
export const BEAMS = {
  optical: { tel: 'VLT/SPHERE', band: '1.6 µm', arcsec: 0.04 },
  mir: { tel: 'JWST/MIRI', band: '10 µm', arcsec: 0.33 },
  mm: { tel: 'ALMA', band: '1.25 mm', arcsec: 0.035 },
  co: { tel: 'ALMA', band: '1.3 mm', arcsec: 0.15 }
};
// the beam's FWHM in au at DIST_PC (an arcsecond at a parsec is an au), 0 for a look with none (the model look)
export const beamAu = (id) => (BEAMS[id] ? BEAMS[id].arcsec * DIST_PC : 0);
// and as the page writes it, to two figures (5.6, 46, 4.9, 21)
export const beamAuText = (id) => String(+beamAu(id).toPrecision(2));
// a Gaussian's FWHM over its sigma, 2 sqrt(2 ln 2)
export const FWHM_SIGMA = 2 * Math.sqrt(2 * Math.LN2);
// the looks by their tables' mode (looks/*.js: 0 the model, 1 visible light, 2 the mid-infrared, 3 the millimetre, 4 the gas line)
export const LOOK_OF_MODE = [null, 'optical', 'mir', 'mm', 'co'];
