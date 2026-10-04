# Local care and repair providers

The Asana story **Discovery: Preload local clothing-care and repair providers**. Members find
tailors, shoe repairers and dry cleaners near them from Discover (**Care & repair near you**)
or from a guide's **When to see a specialist** note.

## Source: OpenStreetMap (decided 2026-10-04)

- **Why OSM:** listings are free, and unlike Google Places they may be stored and cached.
  Google's terms only allow keeping place IDs, so Google can't be used to preload a
  directory.
- **Licence:** OSM data is © OpenStreetMap contributors under the ODbL.
  - Every API response carries the attribution, and the screen shows it with a link to
    openstreetmap.org/copyright.
  - If we ever publish the collected listings as a database, it must be shared under the
    same licence.
- **Coverage:** good in cities, patchy in small towns. The screen says listings may be out of
  date.

### OSM tags used

| Tag | Shown as |
| --- | --- |
| `shop=tailor`, `craft=tailor` | Tailor, Alterations (unless `tailor:alteration_service=no`) |
| `craft=dressmaker` | Alterations |
| `craft=shoemaker`, `shop=shoe_repair` | Shoe repair |
| `shop=dry_cleaning`, `shop=laundry` with `dry_cleaning=yes` | Dry cleaner |

Places without a name are skipped. `tailor:bespoke_tailoring=yes` is shown as a specialty.

## More details: Google search

Each listing has **More details**, which opens a Google search for the business name and
address in the browser. Google's own listing usually shows current hours, reviews and photos.
This uses no Google API, needs no key and costs nothing.

## How it works

1. **Choosing an area:** the member enters a town, city or postcode. The API looks it up with
   OSM's Nominatim (`GET /care/places`). The chosen area is saved on the device only, and the
   app never asks for location permission.
2. **Fetching providers:** `GET /care/providers` asks OSM's Overpass API for every care tag
   around the area, then filters by distance and type, nearest first, within 10 km by
   default.
3. **Caching:** results are cached per area of about 5 km for a week, so searches nearby reuse
   one OSM request, and simultaneous searches share it.
   - If OSM is down, the last cached list is served instead.
   - Requests to OSM are at least 1.1 seconds apart and identify the app, as
     [Nominatim's](https://operations.osmfoundation.org/policies/nominatim/) and Overpass's
     usage policies require.

## Before launch

- **Contact address:** set `OSM_CONTACT` to a contact email for the operations team. It's sent
  to OSM in the request's User-Agent header.
- **Heavy traffic:** if traffic outgrows the free public OSM services (Nominatim allows about
  one request a second), run our own Overpass and Nominatim, or use a hosted OSM provider.
  Then set `OVERPASS_URL` and `NOMINATIM_URL`.
- **Storage:** cached areas are kept in memory only. After a restart they are fetched from
  OpenStreetMap again; applications and reports are the data saved in Firestore.
- **Later:** add a "Use my location" option (it needs location permission), and let owners
  claim and correct their listing.
