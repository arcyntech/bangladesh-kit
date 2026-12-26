// Runs the JavaScript packages on the inputs given on stdin, for test_parity.py.
import { readFileSync } from 'node:fs';
import phone from '../../packages/bd-phone/index.cjs';
import geo from '../../packages/bangladesh-geo/index.cjs';

const { phones, places } = JSON.parse(readFileSync(0, 'utf8'));
const id = (x) => x && x.id;

process.stdout.write(
  JSON.stringify({
    phones: phones.map((p) => [
      phone.normalize(p),
      phone.isValid(p),
      phone.toE164(p),
      phone.operator(p),
      phone.format(p),
      phone.format(p, { style: 'international' }),
      phone.maskPhone(p),
    ]),
    places: places.map((p) => [
      id(geo.findDistrict(p)),
      id(geo.findDivision(p)),
      id(geo.divisionOf(p)),
      geo.search(p, { limit: 100 }).map((r) => [r.type, r.score, r.item.id]),
    ]),
    divisions: geo.divisions().map((d) => [d.id, d.name, d.bn, d.aliases]),
    districts: geo.districts().map((d) => [d.id, d.name, d.bn, d.divisionId, d.aliases]),
  }),
);
