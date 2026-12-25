// The videos of the landing page. A file src/assets/videos/hero.mp4 with its
// first picture hero.webp is found by itself. Without the video, a class photo
// is shown in its place.
const files = import.meta.glob('../assets/videos/*.{mp4,webp}', { eager: true, query: '?url', import: 'default' });

const find = (name) => ({
  video: files[`../assets/videos/${name}.mp4`],
  poster: files[`../assets/videos/${name}.webp`],
});

export const clips = { hero: find('hero'), process: find('process'), learn: find('learn'), circle: find('circle') };
export const hasClips = Object.values(clips).some((clip) => clip.video);
