// The Galaxy's shape (kpc), shared by its map and its march. Four log-spiral arms of pitch 12 degrees, a quarter turn of phase
// apart, placed so that the Sagittarius arm crosses the line from the Sun to the centre at 6.8 kpc and the Perseus arm 9.5 kpc
// out (the Sun at 8.2 between them; Reid et al. 2019 put them near 6.6 and 10); the major arms (Perseus, Scutum-Centaurus) richer
// in old stars; the Local arm, a spur just outside the Sun. A long bar 27 degrees from the Sun's line, its near end at positive
// longitudes. The rotation is clockwise seen from the north pole, so the arms trail with the azimuth growing outward.
export const GAL = {
  MAP_R: 18, PITCH: 12, R_SGR: 6.8, BAR: 153,
  // (arms in order of phase: Perseus, Sagittarius-Carina, Scutum-Centaurus, Norma; their weights in young stars and in old)
  ARMS: [[1.0, 1.0], [0.7, 0.3], [1.0, 1.0], [0.6, 0.3]]
};
export const TANP = Math.tan(GAL.PITCH * Math.PI / 180);
const PSI_SGR = Math.PI - Math.log(GAL.R_SGR) / TANP;
export const ARM_PSI = [PSI_SGR - Math.PI / 2, PSI_SGR, PSI_SGR + Math.PI / 2, PSI_SGR + Math.PI];
