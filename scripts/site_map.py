"""Build site/data/india-map.json: one outline per state and union territory, as SVG path data.

Source: https://github.com/udit-001/india-maps-data (district GeoJSON, Census 2011 with later
state changes: Telangana, Ladakh, and the merged Dadra and Nagar Haveli and Daman and Diu). The
districts of each state are dissolved into one outline, projected with an Albers equal-area cone
centred on India, simplified, and written as path strings in kilometres.

    python scripts/site_map.py /path/to/india-maps-data

The outlines follow the boundary as that source draws it, which includes Ladakh and Jammu and Kashmir
as India's official map shows them. The page says the map is for orientation only.
"""
import json
import pathlib
import sys

from pyproj import Transformer
from shapely.geometry import shape
from shapely.ops import transform, unary_union

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
FILES = {
    "Andaman and Nicobar Islands": "andaman-and-nicobar-islands", "Andhra Pradesh": "andhra-pradesh",
    "Arunachal Pradesh": "arunachal-pradesh", "Assam": "assam", "Bihar": "bihar", "Chandigarh": "chandigarh",
    "Chhattisgarh": "chhattisgarh", "Delhi": "delhi",
    "Dadra and Nagar Haveli and Daman and Diu": "dnh-and-dd", "Goa": "goa", "Gujarat": "gujarat",
    "Haryana": "haryana", "Himachal Pradesh": "himachal-pradesh", "Jammu and Kashmir": "jammu-and-kashmir",
    "Jharkhand": "jharkhand", "Karnataka": "karnataka", "Kerala": "kerala", "Ladakh": "ladakh",
    "Lakshadweep": "lakshadweep", "Madhya Pradesh": "madhya-pradesh", "Maharashtra": "maharashtra",
    "Manipur": "manipur", "Meghalaya": "meghalaya", "Mizoram": "mizoram", "Nagaland": "nagaland",
    "Odisha": "odisha", "Puducherry": "puducherry", "Punjab": "punjab", "Rajasthan": "rajasthan",
    "Sikkim": "sikkim", "Tamil Nadu": "tamil-nadu", "Telangana": "telangana", "Tripura": "tripura",
    "Uttar Pradesh": "uttar-pradesh", "Uttarakhand": "uttarakhand", "West Bengal": "west-bengal",
}
TOL = 1.6          # km, simplification
MIN_AREA = 25.0    # km2, smaller islands and specks are dropped (except where a state is only islands)


def ring_path(coords):
    pts = [f"{x:.1f} {-y:.1f}" for x, y in coords]
    return "M" + "L".join(pts) + "Z"


def main(src):
    src = pathlib.Path(src)
    proj = Transformer.from_crs(
        "EPSG:4326", "+proj=aea +lat_1=12.5 +lat_2=28.5 +lat_0=21 +lon_0=80 +units=km +datum=WGS84", always_xy=True).transform
    out, minx, miny, maxx, maxy = {}, 1e9, 1e9, -1e9, -1e9
    for name, slug in FILES.items():
        d = json.loads((src / "geojson" / "states" / f"{slug}.geojson").read_text(encoding="utf-8"))
        u = unary_union([shape(f["geometry"]).buffer(0) for f in d["features"]])
        u = transform(proj, u)
        u = u.simplify(TOL, preserve_topology=True)
        parts = list(u.geoms) if hasattr(u, "geoms") else [u]
        kept = [p for p in parts if p.area >= MIN_AREA] or [max(parts, key=lambda p: p.area)]
        paths = []
        for p in kept:
            paths.append(ring_path(p.exterior.coords))
            for h in p.interiors:
                if abs(h.area if hasattr(h, "area") else 0) > MIN_AREA:
                    paths.append(ring_path(h.coords))
        main_part = max(kept, key=lambda p: p.area)
        rp = main_part.representative_point()
        x0, y0, x1, y1 = unary_union(kept).bounds
        # the camera should frame the main body, not far-flung islands
        mx0, my0, mx1, my1 = main_part.bounds
        out[name] = {"d": "".join(paths), "box": [round(mx0, 1), round(-my1, 1), round(mx1 - mx0, 1), round(my1 - my0, 1)],
                     "pt": [round(rp.x, 1), round(-rp.y, 1)]}
        minx, miny, maxx, maxy = min(minx, x0), min(miny, y0), max(maxx, x1), max(maxy, y1)
    payload = {"view": [round(minx, 1), round(-maxy, 1), round(maxx - minx, 1), round(maxy - miny, 1)], "states": out,
               "source": "udit-001/india-maps-data, Census 2011 districts with later state changes",
               "projection": "Albers equal-area, kilometres"}
    dest = SITE / "data" / "india-map.json"
    dest.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print("wrote", dest, dest.stat().st_size // 1024, "KB;", len(out), "outlines; view", payload["view"])


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "india-maps-data")
