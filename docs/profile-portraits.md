# Profile portraits

Settings → Edit profile portrait → Create brown-background portrait removes the surrounding background. The original face, hair, body, and clothing pixels remain; there is no face generation, outfit replacement, or face recognition. Members preview the result, zoom and position their face/upper torso, then Save or Cancel. Restore original photo removes the treatment. Choosing another photo clears the previous treatment.

The original and transparent PNG are separate device files. Native cleanup protects both; iOS relocation resolves their saved paths. The shared portrait component renders the PNG against `#8D7567`, fading into the existing `#FBF6EB` paper canvas. Header/footer and profile scroll-collapse behavior are unchanged.

Web builds include a pinned MediaPipe Selfie Segmentation model. The editor loads it from the app origin on demand and saves the transparent result in browser photo storage. Browser processing works in device-only mode. The private worker instructions below apply to native apps.

## Native private worker setup (required before live background removal works)

The Node API calls a private [rembg HTTP server](https://github.com/danielgatis/rembg#rembg-s) using multipart `file` and explicit `model=u2net_human_seg`. It requests an alpha PNG and never asks the worker to replace subject pixels. Do not expose this worker directly to app clients or the public Internet. On production infrastructure use private networking or an authenticated proxy; the API can send `PORTRAIT_WORKER_TOKEN` as a Bearer token to that proxy.

For a local development worker:

```sh
python3 -m venv /tmp/wearence-portrait-env
/tmp/wearence-portrait-env/bin/pip install 'rembg[cpu,cli]'
/tmp/wearence-portrait-env/bin/rembg s --host 127.0.0.1 --port 7000 --no-ui
```

Set on the **Node API only**:

```dotenv
PORTRAIT_WORKER_URL=http://127.0.0.1:7000/api/remove
PORTRAIT_MAX_PER_HOUR=30
# Optional, only for a proxy configured to validate this token:
# PORTRAIT_WORKER_TOKEN=...
```

Point the app's existing `EXPO_PUBLIC_API_URL` to that API and sign in. No worker URL/token belongs in the app bundle. The API requires a member access token, accepts existing supported image types up to 8 MB, allows one worker request at a time per API instance, caps requests per hour, times out at 60 seconds, and rejects invalid/non-alpha/oversized output. Responses use `Cache-Control: no-store`; the Node API does not store or log photos. Worker deployments must likewise avoid request-body logging and retention. Its model weights download on first use; warm up the human model before serving users. Pin the tested worker package/container version during deployment and validate its model license separately from rembg's license.

Without a worker, the API honestly returns unavailable and the original stays unchanged. This PR adds the integration; it does not provision or deploy a worker. Local tests cover the API contract with a simulated alpha PNG, not real segmentation quality. Test real portraits with varied hair, clothing, lighting and skin tones before rollout, and verify preview framing on Android, iOS and web. The app's existing web photo storage is a preview fallback: original browser blob URLs can expire; native originals are durable. Very large web PNGs can exceed browser account-storage limits, reported by AccountContext.

## When the native portrait button does not work

Merging the app code does not deploy the segmentation worker. The current root
Dockerfile builds only the Node API, so it cannot remove backgrounds by itself.
The running API needs `PORTRAIT_WORKER_URL` pointing to the private, running
worker described above. Rebuild the app with `EXPO_PUBLIC_API_URL` pointing to
that API and sign in; device-only mode cannot call this authenticated endpoint.

The editor now submits directly instead of disabling creation after a failed
availability check. Failed requests show an error and leave a retry button.
A build with no API URL explains that processing is not connected; a device-only
session offers a sign-in button. None of these cases replaces the original photo.

Before releasing, verify with a signed-in account and a real portrait: POST
`/content/profile-portrait` must return an alpha PNG, then save the portrait and
reopen the profile. The automated tests use a fixture worker and do not verify
that the deployed worker exists or that real segmentation succeeds.
