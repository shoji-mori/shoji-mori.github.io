// The telescopes' beams (the look panel's choice, none at first; the owner's requests of 2026-12-10, a beam's smearing for each
// wavelength, and of 2026-12-29, more of them, the best that can be had first): an observed look as a telescope resolves it, its
// picture convolved with a round Gaussian of the beam's full width at half maximum, for a disk at the distance of the Taurus clouds,
// 140 pc, where an arcsecond is 140 au (renderer.js beamPass). Each look has the instruments that image disks in its light, the
// sharpest first, which is the one it takes when none is named; those being built (soon) stand last:
//   - visible light (the look's scattered starlight; its note names the near-infrared too): VLT/SPHERE's ZIMPOL at 0.65 um, 0.022"
//     (22 to 28 mas in V, R and I: Schmid et al. 2018, A&A 619, A9, arXiv:1808.05008); SPHERE at 1.6 um, 0.04" (the 8.2 m
//     telescope's diffraction limit there, 1.03 lambda / D = 0.041", the core its adaptive optics give in the H band); the ELT's
//     MICADO at 1.6 um, 0.009" (the same limit of 39 m, 0.0087");
//   - the mid-infrared: the VLTI's MATISSE in the N band, 0.01" (an interferometer; "as small as 10 mas": Matter et al. 2016,
//     arXiv:1608.02350); VLT/VISIR, 0.3" (its manual, VLT-MAN-ESO-14300-3514: diffraction limited images of about 0.3" FWHM in the
//     N band; the limit at 10 um, 0.26"); JWST/MIRI at 10 um (F1000W), 0.33" (the point spread function's FWHM measured in flight,
//     0.328": Dicken et al. 2024, arXiv:2403.16686, its table 2; the 6.5 m mirror's diffraction limit, 0.327"); the ELT's METIS at
//     10 um, 0.055" (the limit of 39 m, 0.0545");
//   - the millimetre: ALMA in its widest configuration, C-10, of 16.2 km: 0.015" at 0.87 mm and 0.022" at 1.3 mm (the finer of the two
//     values that its Proposer's Guide gives, Cycle 13, table A-1; TW Hya has been imaged at 0.87 mm with 0.024" x 0.018": Andrews et
//     al. 2016, ApJL 820, L40, arXiv:1603.09352); DSHARP at 1.25 mm, 0.035" (Andrews et al. 2018, ApJL 869, L41, arXiv:1812.04040:
//     0.035", 5 au); the survey of 32 disks in Taurus at 1.33 mm, 0.12" (Long et al. 2018, ApJ 869, 17, arXiv:1810.06044);
//   - the gas line: ALMA at 1.3 mm: C-10 as above, 0.022"; DSHARP's CO in HD 163296, 0.10" (0.104" x 0.095": Isella et al. 2018, ApJL
//     869, L49, arXiv:1812.04047); MAPS, 0.15" (the circularized beam of its band 6 line images, Czekala et al. 2021, ApJS 257, 2,
//     arXiv:2109.06188).
// The beam is round, as these images' restoring beams are made; the light from beyond the picture's edges is not drawn into it. Its
// size alone is taken: neither the noise (a line at 0.022" would take a very long exposure) nor the wavelength the picture is drawn for.

export const DIST_PC = 140;
export const BEAMS = {
  optical: [
    { id: 'zimpol', tel: 'VLT/SPHERE', band: '0.65 µm', arcsec: 0.022 },
    { id: 'sphere', tel: 'VLT/SPHERE', band: '1.6 µm', arcsec: 0.04 },
    { id: 'micado', tel: 'ELT/MICADO', band: '1.6 µm', arcsec: 0.009, soon: true }
  ],
  mir: [
    { id: 'matisse', tel: 'VLTI/MATISSE', band: '10 µm', arcsec: 0.01 },
    { id: 'visir', tel: 'VLT/VISIR', band: '10 µm', arcsec: 0.3 },
    { id: 'miri', tel: 'JWST/MIRI', band: '10 µm', arcsec: 0.33 },
    { id: 'metis', tel: 'ELT/METIS', band: '10 µm', arcsec: 0.055, soon: true }
  ],
  mm: [
    { id: 'long', tel: 'ALMA', band: '0.87 mm', arcsec: 0.015 },
    { id: 'long6', tel: 'ALMA', band: '1.3 mm', arcsec: 0.022 },
    { id: 'dsharp', tel: 'ALMA', band: '1.25 mm', arcsec: 0.035 },
    { id: 'taurus', tel: 'ALMA', band: '1.33 mm', arcsec: 0.12 }
  ],
  co: [
    { id: 'long6', tel: 'ALMA', band: '1.3 mm', arcsec: 0.022 },
    { id: 'dsharp', tel: 'ALMA', band: '1.3 mm', arcsec: 0.1 },
    { id: 'maps', tel: 'ALMA', band: '1.3 mm', arcsec: 0.15 }
  ]
};
// the one chosen for a look (beam: its id; of another look's, or true: the sharpest), null for none, and for the model look
export const beamOf = (look, beam) => (beam && BEAMS[look] ? BEAMS[look].find((b) => b.id === beam) || BEAMS[look][0] : null);
// as a link has it (state.js): 1, the one that the look had when there was one alone
const WAS = { optical: 'sphere', mir: 'miri', mm: 'dsharp', co: 'maps' };
export const beamFrom = (look, text) => { const id = text === '1' ? WAS[look] : text; return BEAMS[look]?.some((b) => b.id === id) ? id : false; };
// its FWHM in au at DIST_PC (an arcsecond at a parsec is an au), 0 for none
export const beamAu = (look, beam) => (beamOf(look, beam)?.arcsec || 0) * DIST_PC;
// and as the page writes it, to two figures (5.6, 46, 4.9, 21)
export const auText = (au) => String(+au.toPrecision(2));
export const beamAuText = (look, beam) => auText(beamAu(look, beam));
// a Gaussian's FWHM over its sigma, 2 sqrt(2 ln 2)
export const FWHM_SIGMA = 2 * Math.sqrt(2 * Math.LN2);
// the looks by their tables' mode (looks/*.js: 0 the model, 1 visible light, 2 the mid-infrared, 3 the millimetre, 4 the gas line)
export const LOOK_OF_MODE = [null, 'optical', 'mir', 'mm', 'co'];
