# Label scanning, footwear and materials

Wearence's garment editor (including Edit outfit) now offers Scan label with camera and Upload label photo. Clothing tags, care labels, shoe tongue labels and shoebox labels use the same OCR flow. Scans remain suggestions until the user reviews the extracted text, explicitly chooses a brand or types a custom brand, and taps Apply reviewed details. Unmatched brands remain manual entries. No product identity or authenticity is inferred.

The API's POST /content/scan-label sends raw images up to 8 MB to Google Cloud Vision TEXT_DETECTION using the existing GOOGLE_VISION_API_KEY or Cloud Run service-account token. Images and raw text are not persisted or logged by this API. Responses use no-store. Missing credentials, unreadable/empty images, provider failures and request limits return actionable errors. LABEL_SCAN_MAX_PER_HOUR defaults to 60 calls per API instance, globally, without trusting forwarded client headers. This is not a distributed account quota; keep Cloud Vision project quotas configured for a scaled deployment.

Google reference: https://cloud.google.com/vision/docs/ocr
Expo picker reference: https://docs.expo.dev/versions/latest/sdk/imagepicker/

## Editing and compatibility

Existing Shoes category IDs remain unchanged; the category button is labeled Footwear. Optional subtypes, printed size and size system, upper/lining/sole materials, style code, manufacturing country and care text persist with each garment and appear on outfit details. Existing records need no migration. Fabric construction (knit, woven, denim, jersey, satin, twill, fleece, velvet, canvas, or free text for other/unknown) is stored apart from the fiber blend. Portfolio can filter outfits by garment category, and by footwear type when Footwear is selected; Shoes records without a type still appear under All footwear. Material choices include the shared fiber catalog, leather, suede, rubber, EVA, hemp and cashmere, plus custom text. Lyocell (including the search typo lycell) and modal have distinct knowledge pages. Fiber blend text supports unknown percentages; explicit amounts outside (0,100] or totaling over 100 are rejected when continuing to preview. Multi-component labels must be separated into upper/lining/sole fields before applying.

## Deployment and manual verification

Deploy the API and rebuilt web/iOS/Android app together. No new dependency or client-side API key is required. Confirm Vision OCR is enabled for the deployed service account. A live OCR request and device permission flows still require real-device/staging validation; automated tests use mocked Vision responses.

Check: camera and photo-library permission denial/cancel; web upload; clear and blurred labels; unknown/ambiguous brands; correction and discard without modifying a garment; apply then reopen/edit a saved outfit; legacy Shoes items; material aliases and invalid blend totals; offline/server errors. Scanning does not alter the outfit's public photos.
