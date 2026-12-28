// Defaults to the frontend under test (public/sample-media). Set `sampleMediaBaseUrl` to a public
// host when the backend refuses private addresses, since glific.test resolves to 127.0.0.1.
const SAMPLE_MEDIA_BASE_URL = String(
  Cypress.expose('sampleMediaBaseUrl') ??
    `${String(Cypress.config('baseUrl')).replace(/\/$/, '')}/sample-media`
).replace(/\/$/, '');

export const SAMPLE_MEDIA = {
  image: `${SAMPLE_MEDIA_BASE_URL}/sample01.jpg`,
  audio: `${SAMPLE_MEDIA_BASE_URL}/sample01.mp3`,
  video: `${SAMPLE_MEDIA_BASE_URL}/sample01.mp4`,
  document: `${SAMPLE_MEDIA_BASE_URL}/sample01.pdf`,
  sticker: `${SAMPLE_MEDIA_BASE_URL}/SampleSticker01.webp`,
};
